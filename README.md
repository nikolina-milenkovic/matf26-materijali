## Automatsko pokretanje aplikacije

**Za automatsko pokretanje kompletne aplikacije potrebno je u treminalu pokrenuti sledecu komandu:**

```bash
./start.sh
```

## Pokretanje projekta u terminalu

1. **Pokretanje MiniStack-a i StackDeck-a:**

   ```bash
   docker compose up -d
   ```

2. **Instalacija npm paketa:**

   ```bash
   ./bin/npm install
   ```

3. **Deploy projekta:**

   ```bash
   ./bin/npm run deploy
   ```

4. **Dobijanje linka do web stranice:**

   ```bash
   ./bin/npm run upload
   ```

5. **Pristupanje web stranici:**

   ```bash
   otvoriti dobijeni link u web pregledacu
   ```
   
6. **Isključivanje MiniStack-a i StackDeck-a:**

   ```bash
   docker compose down
   ```

## Dodatne komande

1. **Ručno pozivanje Lambda funkcija:**

   ```bash
   ./bin/npm run invoke -- <funkcija>
   ```

2. **Praćenje ispisa Lambda funkcije u poslednjih 10 minuta:**

   ```bash
   ./bin/npm run logs -- <funkcija>
   ```

3. **Dobijanje adrese API-ja:**

   ```bash
   ./bin/npm run url
   ```

4. **Dobijanje informacija o deploy-ovanim resursima:**

   ```bash
   ./bin/npm run info
   ```
