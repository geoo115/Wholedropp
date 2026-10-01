# Build Stage
FROM golang:1.27-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache git

# Copy dependency files
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build the binary
RUN CGO_ENABLED=0 GOOS=linux go build -o api ./cmd/api

# Run Stage
FROM alpine:latest

WORKDIR /app

# Install runtime dependencies (certificates, timezone)
RUN apk add --no-cache ca-certificates tzdata

# Copy binary from builder
COPY --from=builder /app/api .

# Non-root runtime: the API only needs to write ./uploads
RUN addgroup -S app && adduser -S app -G app \
    && mkdir -p /app/uploads && chown -R app:app /app
USER app

# Expose port
EXPOSE 8080

# Run the application
CMD ["./api"]
