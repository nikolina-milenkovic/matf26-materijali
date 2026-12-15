# Shop products in DynamoDB, then a shop page in S3: starter for lesson 07

One folder for the whole lesson, in two parts.

**Part 1.** A small shop API, the running example from lecture 03, on a **DynamoDB** table. In this starter
the table is already in `serverless.yml` (partition key `category`, sort key `productId`), with its
`TABLE_NAME` variable and a single permission, `dynamodb:Scan`, as in lesson 06. During the lecture we see
why the table has these keys (the access patterns from lecture 04), fill it, read it with **Query**,
**GetItem** and **Scan**, and add a **GSI**, with one new permission for each new operation.

**Part 2.** A small shop page is already in `web/` (HTML, CSS and JavaScript). During the lecture we put it
into an **S3 bucket** set up as a static website, let it call the API with `fetch`, and fix the error the
browser shows with **CORS**. Part 2 continues in this folder from where part 1 ends.

Everything runs on **[MiniStack](https://github.com/ministackorg/ministack)**, a free local AWS emulator
in Docker, and is deployed with **Serverless Framework v3**. Nothing goes to a real AWS account.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the diagrams and the goal of each part.

| Piece | Starter | Goal of the lecture |
|---|---|---|
| `seedProducts` (no URL, `npm run invoke`) | Returns `{ "seeded": 0 }` | Part 1: writes the 7 products with `BatchWriteItem` |
| `GET /products?category=...&maxPrice=...` | Logs the request, returns an empty list | Part 1: `Scan`, `Query` or `Query` on a GSI, depending on the question |
| `GET /products/{category}/{id}` | Ready: `GetItem` by `category` + `productId` (404 until the table is filled) | Part 1: its `GetItem` permission is added |
| The page's files | only in `web/` on your disk | Part 2: in the S3 bucket `products-web-local`, served as a website |
| `loadProducts` in `web/app.js` | shows "loadProducts is not written yet." | Part 2: calls `GET /products` with `fetch` |
| `scripts/upload-web.js` | ready: uploads `web/*` with `PutObject` and a `ContentType` (`npm run upload`) | Part 2: used once the bucket exists |
| `serverless.yml` | the table, three functions and one permission (Scan) | Part 1: permissions + GSI. Part 2: the bucket, its policy and CORS |

## Prerequisites

- **Docker** with Compose v2 (`docker compose version` should work)
  - macOS / Windows: [Docker Desktop](https://www.docker.com/products/docker-desktop/)
  - Linux: Docker Engine + the `docker-compose-plugin` package
- **Chrome or Firefox** for part 2. The local URLs use `*.localhost` names, which these browsers resolve by
  themselves.

You don't need Node.js, npm, the AWS CLI or an AWS account.

## Quick start

1. Start MiniStack (`localhost:4566`) and StackDeck, a web console for it (`localhost:4577`):

   ```sh
   docker compose up -d
   ```

2. Install the npm packages, deploy and print the API's URLs. On Windows, write
   `bin\npm` instead of `./bin/npm`.

   ```sh
   ./bin/npm install
   ./bin/npm run deploy
   ./bin/npm run url
   ```

   `npm run url` prints one line per route:

   ```
   GET http://4724d766.execute-api.localhost:4566/products
   GET http://4724d766.execute-api.localhost:4566/products/{category}/{id}
   ```

   The API ID (`4724d766` above) is new every time MiniStack starts, so copy yours from this output.

> MiniStack keeps everything in memory. After `docker compose down`, run `npm run deploy` again.

## Calling the API

```sh
API=http://4724d766.execute-api.localhost:4566   # use your own ID

curl "$API/products?category=groceries"
curl "$API/products/groceries/3"
./bin/npm run invoke -- seedProducts
```

Keep the address in quotes: in zsh (the macOS terminal) an unquoted `?` is a file-name wildcard.

In the starter `listProducts` and `seedProducts` answer with a placeholder, and `getProduct` finds nothing
because the table is still empty:

```
{"message":"listProducts called, nothing read yet","products":[]}
{"message":"Product 3 not found in groceries"}
{ "seeded": 0 }
```

## Seeing what the Lambdas print

```sh
./bin/npm run logs -- listProducts
```

```
INFO	Request: GET /products
INFO	Query params: { category: 'groceries', maxPrice: '10' }
INFO	Path params: {}
INFO	Body: null
INFO	Count: 2 ScannedCount: 2
```

The same logs are in StackDeck: http://localhost:4577 → **CloudWatch** →
`/aws/lambda/products-db-local-listProducts`.

## StackDeck

http://localhost:4577 looks like the AWS Console. In this lesson the most useful pages are:

- **DynamoDB** → `products-local`: the items, the key schema and the `CategoryPriceIndex` index
- **API Gateway** → `local-products-db`: the two routes
- **S3** → `products-web-local`: the page's files (part 2)
- **CloudFormation**: the `products-db-local` stack
- **CloudWatch**: the Lambda logs

## npm scripts

| Command | What it does |
|---|---|
| `npm run deploy` | Deploys the CloudFormation stack (table, Lambdas, API; the bucket and its policy once part 2 adds them) |
| `npm run invoke -- seedProducts` | Writes the 7 products into the table |
| `npm run upload` | Uploads the files in `web/` to the bucket (after part 2 adds the bucket) |
| `npm run url` | Prints working URLs for every route |
| `npm run logs -- <function>` | Prints a function's logs |
| `npm run invoke -- <function> --data '<event JSON>'` | Calls a function directly, without HTTP |
| `npm run info` | Shows what's deployed |
| `npm run remove` | Deletes the stack (and the table with its data) |

## Using `node`, `npm`, `npx` and `sls` without installing Node

The `bin/` folder contains wrapper scripts that run the command in a Node.js container (the `node`
service in `docker-compose.yml`). Activate them once per terminal, **from the project root**:

| Shell | Activate | Undo |
|---|---|---|
| macOS / Linux (bash, zsh) | `source bin/activate` | `deactivate_node` |
| Windows PowerShell | `.\bin\activate.ps1` | close the window |
| Windows cmd.exe | `bin\activate.cmd` | close the window |

If PowerShell says *"running scripts is disabled on this system"*, paste this line instead:

```powershell
$env:PATH = "$PWD\bin;$env:PATH"
```

## Project layout

```
├── functions/
│   ├── seedProducts.js     # starter: returns { seeded: 0 }
│   ├── listProducts.js     # starter: GET /products, placeholder
│   ├── getProduct.js       # GET /products/{category}/{id}: GetItem by the full key (ready)
│   ├── products-data.js    # the 7 products, with their category + productId keys
│   ├── db.js               # one DynamoDB client shared by all functions
│   └── http.js             # logRequest() and json() helpers from lesson 06
├── web/
│   ├── index.html          # the shop page: a form and a table
│   ├── app.js              # reads ?api=, fills the table; loadProducts comes in part 2
│   └── style.css
├── scripts/
│   └── upload-web.js       # PutObject for every file in web/, with its ContentType
├── docs/
│   ├── architecture-part1.png   # diagrams used in ARCHITECTURE.md
│   ├── architecture-part2.png
│   ├── architecture-part1.py    # sources of the diagrams
│   └── architecture-part2.py
├── serverless.yml          # functions, routes, the table and one permission (Scan)
├── package.json            # AWS SDK for DynamoDB (dependencies), S3 SDK + serverless (devDependencies)
├── docker-compose.yml      # ministack, stackdeck, node (used by bin/)
└── bin/                    # node/npm/npx/sls wrappers
```

## Cleaning up

```sh
docker compose down
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot connect to the Docker daemon` | Start Docker Desktop (or `sudo systemctl start docker` on Linux) |
| `unknown flag: --progress` / `'compose' is not a docker command` | Compose v2 isn't installed as a Docker plugin. With Homebrew + Colima: `brew install docker-compose`, then `mkdir -p ~/.docker/cli-plugins && ln -sfn /opt/homebrew/opt/docker-compose/bin/docker-compose ~/.docker/cli-plugins/docker-compose` |
| `port is already allocated` (4566 or 4577) | Something else uses the port. Stop it, or change the left side of the port mapping in `docker-compose.yml` |
| ``Inaccessible host: `ministack'`` from `npm run deploy` | MiniStack isn't running. Run `docker compose up -d` |
| `zsh: no matches found: http://...?category=...` | Put the address in quotes: `curl "$API/products?category=groceries"` |
| `{"message":"Not Found"}` | Wrong API ID (MiniStack was restarted) or wrong path. Run `npm run url` again |
| `"count": 0` for a category you know is there | The key is an exact string: `groceries`, not `Groceries` |
| Every list is empty, or the page says `0 returned` | MiniStack was restarted and the table is empty. Run `npm run invoke -- seedProducts` |
| `ValidationException ... Type mismatch for Index Key price` | `price` is a Number in the GSI. Write `7.99`, not `"7.99"` |
| `The table does not have the specified index: CategoryPriceIndex` | The index name in `serverless.yml` and in `listProducts.js` must match letter by letter |
| `AccessDeniedException` on real AWS, only for `?category=...&maxPrice=...` | The IAM statement is missing the index ARN (`.../index/*`) |
| `Cannot find package '@aws-sdk/client-dynamodb'` or `'@aws-sdk/client-s3'` | Run `npm install`, check that both `@aws-sdk/*` DynamoDB packages are under `dependencies`, then `npm run deploy` |
| `Error: Failed to fetch`, console says *blocked by CORS policy* | `provider.httpApi.cors` is missing, or not deployed yet. Or the page's address isn't exactly the origin in `allowedOrigins` (for example `http://localhost:4566/products-web-local/index.html` is a different origin) |
| The page says `Add ?api=...` | Add `?api=http://<id>.execute-api.localhost:4566` (from `npm run url`) to the page's address |
| The browser downloads `index.html` instead of showing it | The file was uploaded without `ContentType: "text/html"` |
| You see XML listing the files | You opened `/`. Open `/index.html` |
| `NoSuchBucket` from `npm run upload` | The bucket isn't deployed yet. Run `npm run deploy` |
| `This site can't be reached` for a `*.localhost` address | Use Chrome or Firefox |
| Serverless prints deprecation warnings | Expected: Serverless v3 is no longer updated. They're harmless |
