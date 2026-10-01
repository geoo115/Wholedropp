package main

import (
	"fmt"
	"os"

	"github.com/SherClockHolmes/webpush-go"
)

func main() {
	privateKey, publicKey, err := webpush.GenerateVAPIDKeys()
	if err != nil {
		panic(err)
	}
	f, err := os.Create("vapid_keys.txt")
	if err != nil {
		panic(err)
	}
	defer f.Close()
	fmt.Fprintf(f, "\n# VAPID Keys for Web Push\nVAPID_PRIVATE_KEY=%s\nVAPID_PUBLIC_KEY=%s\nNEXT_PUBLIC_VAPID_PUBLIC_KEY=%s\n", privateKey, publicKey, publicKey)
}
