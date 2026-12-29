// Package pgtest gives integration tests a real PostgreSQL 15 with the
// production schema and every migration applied.
//
// One container is started per test binary; each test then gets its own
// database cloned from a migrated template, so tests are isolated and
// can run in parallel without paying the schema cost again.
//
// With TEST_DATABASE_URL set, a server that runs already is used in place of the
// container; it needs psql, and a role that may create databases. The databases
// of the tests are dropped, the template of each test binary (app_template_*)
// stays. It is not DATABASE_URL, which names the application's own database.
//
// Tests using it are skipped under `go test -short`.
package pgtest

import (
	"bufio"
	"context"
	"crypto/rand"
	"database/sql"
	"fmt"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/testcontainers/testcontainers-go"
	"github.com/testcontainers/testcontainers-go/modules/postgres"
	"github.com/testcontainers/testcontainers-go/wait"
)

var templateDB = "app_template"

var (
	once     sync.Once
	adminDSN string // connects to the "postgres" maintenance DB
	baseDSN  string // DSN with a %s placeholder for the database name
	initErr  error
	dbSeq    atomic.Int64
)

// New returns a connection to a fresh, fully migrated database.
func New(t *testing.T) *sql.DB {
	t.Helper()
	if testing.Short() {
		t.Skip("integration test: needs Docker (run without -short)")
	}

	once.Do(start)
	if initErr != nil {
		t.Fatalf("pgtest: %v", initErr)
	}

	name := fmt.Sprintf("t_%s_%d_%d", strings.TrimPrefix(templateDB, "app_template"), os.Getpid(), dbSeq.Add(1))
	admin, err := sql.Open("pgx", adminDSN)
	if err != nil {
		t.Fatalf("pgtest: open admin: %v", err)
	}
	defer admin.Close()
	if _, err := admin.Exec(fmt.Sprintf(`CREATE DATABASE %s TEMPLATE %s`, name, templateDB)); err != nil {
		t.Fatalf("pgtest: clone template: %v", err)
	}

	db, err := sql.Open("pgx", fmt.Sprintf(baseDSN, name))
	if err != nil {
		t.Fatalf("pgtest: open test db: %v", err)
	}
	db.SetMaxOpenConns(25)
	t.Cleanup(func() {
		db.Close()
		if admin, err := sql.Open("pgx", adminDSN); err == nil {
			defer admin.Close()
			_, _ = admin.Exec("DROP DATABASE IF EXISTS " + name + " WITH (FORCE)")
		}
	})
	return db
}

func start() {
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Minute)
	defer cancel()

	root, err := backendRoot()
	if err != nil {
		initErr = err
		return
	}
	schema, err := psqlCompatibleSchema(filepath.Join(root, "database", "schema.sql"))
	if err != nil {
		initErr = err
		return
	}

	if dsn := os.Getenv("TEST_DATABASE_URL"); dsn != "" {
		initErr = startOn(ctx, root, schema, dsn)
		return
	}

	ctr, err := postgres.Run(ctx, "postgres:15-alpine",
		postgres.WithDatabase(templateDB),
		postgres.WithUsername("postgres"),
		postgres.WithPassword("postgres"),
		postgres.WithInitScripts(schema),
		testcontainers.WithWaitStrategy(
			wait.ForLog("database system is ready to accept connections").
				WithOccurrence(2).WithStartupTimeout(2*time.Minute)),
	)
	if err != nil {
		initErr = fmt.Errorf("start postgres container: %w", err)
		return
	}
	// The container is removed by the testcontainers reaper when the test
	// binary exits.

	host, err := ctr.Host(ctx)
	if err != nil {
		initErr = err
		return
	}
	port, err := ctr.MappedPort(ctx, "5432/tcp")
	if err != nil {
		initErr = err
		return
	}
	baseDSN = fmt.Sprintf("postgres://postgres:postgres@%s:%s/%%s?sslmode=disable", host, port.Port())
	adminDSN = fmt.Sprintf(baseDSN, "postgres")

	initErr = migrateTemplate(root)
}

// startOn makes the template on a server that is running already. Its name is
// random, because test binaries run beside each other on one server.
func startOn(ctx context.Context, root, schema, dsn string) error {
	u, err := url.Parse(dsn)
	if err != nil {
		return fmt.Errorf("TEST_DATABASE_URL: %w", err)
	}
	templateDB = "app_template_" + strings.ToLower(rand.Text()[:10])
	adminDSN = dsn
	u.Path = "/DBNAME"
	baseDSN = strings.Replace(strings.ReplaceAll(u.String(), "%", "%%"), "/DBNAME", "/%s", 1)
	admin, err := sql.Open("pgx", adminDSN)
	if err != nil {
		return err
	}
	defer admin.Close()
	if _, err := admin.ExecContext(ctx, "CREATE DATABASE "+templateDB); err != nil {
		return fmt.Errorf("create template: %w", err)
	}
	out, err := exec.CommandContext(ctx, "psql", "-q", "-v", "ON_ERROR_STOP=1", "-f", schema, fmt.Sprintf(baseDSN, templateDB)).CombinedOutput()
	if err != nil {
		return fmt.Errorf("load schema: %w: %s", err, out)
	}
	return migrateTemplate(root)
}

func migrateTemplate(root string) error {
	m, err := migrate.New("file://"+filepath.Join(root, "database", "migrations"), fmt.Sprintf(baseDSN, templateDB))
	if err != nil {
		return fmt.Errorf("init migrations: %w", err)
	}
	if err := m.Up(); err != nil && err != migrate.ErrNoChange {
		return fmt.Errorf("apply migrations: %w", err)
	}
	// Release the template's connections so it can be cloned.
	if srcErr, dbErr := m.Close(); srcErr != nil || dbErr != nil {
		return fmt.Errorf("close migrator: %v %v", srcErr, dbErr)
	}
	return nil
}

// backendRoot locates the backend module directory from this file's path.
func backendRoot() (string, error) {
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		return "", fmt.Errorf("cannot resolve pgtest source path")
	}
	// file = <root>/internal/testutil/pgtest/pgtest.go
	return filepath.Clean(filepath.Join(filepath.Dir(file), "..", "..", "..")), nil
}

// psqlCompatibleSchema copies schema.sql without the \restrict lines that
// pg_dump 17.6+ emits, which the psql shipped in postgres:15 rejects.
func psqlCompatibleSchema(path string) (string, error) {
	in, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer in.Close()

	out, err := os.CreateTemp("", "schema-*.sql")
	if err != nil {
		return "", err
	}
	defer out.Close()

	sc := bufio.NewScanner(in)
	sc.Buffer(make([]byte, 1024*1024), 1024*1024)
	w := bufio.NewWriter(out)
	for sc.Scan() {
		line := sc.Text()
		if strings.HasPrefix(line, `\restrict`) || strings.HasPrefix(line, `\unrestrict`) {
			continue
		}
		w.WriteString(line)
		w.WriteByte('\n')
	}
	if err := sc.Err(); err != nil {
		return "", err
	}
	return out.Name(), w.Flush()
}
