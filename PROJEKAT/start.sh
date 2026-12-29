#!/bin/bash

echo "======================================"
echo "       POKRETANJE EV CHARGERS"
echo "======================================"

echo ""
echo "[1/5] Pokretanje MiniStack-a i StackDeck-a..."

if ! docker compose up -d; then
    echo "GRESKA: Nije uspelo pokretanje MiniStack-a i StackDeck-a."
    exit 1
fi

echo ""
echo "[2/5] Instalacija npm paketa..."

if ! ./bin/npm install; then
    echo "GRESKA: Instalacija npm paketa nije uspela."
    exit 1
fi

echo ""
echo "[3/5] Deploy aplikacije..."

if ! ./bin/npm run deploy; then
    echo "GRESKA: Deploy aplikacije nije uspeo."
    exit 1
fi

echo ""
echo "[4/5] Sinhronizacija punjača..."

if ! ./bin/npm run invoke -- syncChargers; then
    echo "GRESKA: Sinhronizacija punjača nije uspela."
    exit 1
fi

echo ""
echo "[5/5] Postavljanje web stranice..."

if ! OUTPUT=$(./bin/npm run upload); then
    echo "GRESKA: Postavljanje web stranice nije uspelo."
    exit 1
fi

echo "$OUTPUT"

URL=$(echo "$OUTPUT" | grep -oE 'http://[^ ]+' | tail -n 1)

if [ -n "$URL" ]; then
    echo ""
    echo "Stranica se otvara..."
    if xdg-open "$URL"; then
        echo ""
        echo "======================================"
        echo "   APLIKACIJA JE USPESNO POKRENUTA!"
        echo "======================================"
    else
        echo "GRESKA: Nije uspelo otvaranje web stranice."
        exit 1
    fi
else
    echo "Greska: Nije pronadjen URL web stranice."
fi
