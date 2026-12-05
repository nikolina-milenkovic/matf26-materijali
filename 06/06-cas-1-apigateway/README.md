# Chargers API: API Gateway as a Lambda trigger

An **HTTP API** in API Gateway with three routes, each connected to its own **Lambda** function. The
Lambdas return dummy charger data from an array, and print the request's query params, path params and
body to the logs. Everything is deployed with **Serverless Framework v3** to
**[MiniStack](https://github.com/ministackorg/ministack)**, a free local AWS emulator that runs in Docker.
Nothing goes to a real AWS account.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the diagram.

| Route | Lambda | Reads |
|---|---|---|
| `GET /chargers?city=Belgrade` | `listChargers` | query params, `event.queryStringParameters` |
| `GET /chargers/{id}` | `getCharger` | path params, `event.pathParameters` |
| `POST /chargers` | `createCharger` | JSON body, `event.body` |

## Prerequisites

- **Docker** with Compose v2 (`docker compose version` should work)
  - macOS / Windows: [Docker Desktop](https://www.docker.com/products/docker-desktop/)
  - Linux: Docker Engine + the `docker-compose-plugin` package

That's all. You don't need Node.js, npm, the AWS CLI or an AWS account.

## Quick start

1. Start MiniStack (the AWS emulator, `localhost:4566`) and StackDeck (a web console,
   `localhost:4577`):

   ```sh
   docker compose up -d
   ```

2. Install the npm packages, deploy, and print the API's URLs. On Windows, write `bin\npm` instead of
   `./bin/npm`.

   ```sh
   ./bin/npm install
   ./bin/npm run deploy
   ./bin/npm run url
   ```

   `npm run url` prints one line per route:

   ```
   GET http://4b4daa45.execute-api.localhost:4566/chargers
   GET http://4b4daa45.execute-api.localhost:4566/chargers/{id}
   POST http://4b4daa45.execute-api.localhost:4566/chargers
   ```

   The API ID (`4b4daa45` above) is new every time MiniStack starts, so copy yours from this output.

> `npm run deploy` also prints URLs ending in `.localhost.localstack.cloud`. That is LocalStack's format,
> and MiniStack doesn't answer on it (you get `NoSuchBucket`). Use the URLs from `npm run url`.

## Calling the API

Put your API's base URL in a variable first (use your own ID):

```sh
API=http://4b4daa45.execute-api.localhost:4566
```

```sh
# All chargers
curl "$API/chargers"

# Filter with a query param
curl "$API/chargers?city=Novi%20Sad"

# One charger, by path param
curl "$API/chargers/3"

# Unknown id → 404
curl -i "$API/chargers/99"

# Create a charger from a JSON body → 201
curl -X POST "$API/chargers" \
  -H "Content-Type: application/json" \
  -d '{"name":"Zira","city":"Belgrade","powerKw":75}'

# Missing fields → 400
curl -i -X POST "$API/chargers" -H "Content-Type: application/json" -d '{"name":"Zira"}'
```

The `GET` URLs also work in a browser.

`createCharger` doesn't save anything. It returns the new charger with a generated `id`, but
`GET /chargers` won't show it, because a Lambda is stateless. Part 2 adds a DynamoDB table for that.

## Seeing what the Lambdas print

Each Lambda prints the request it received:

```
Request: GET /chargers
Query params: { city: 'Novi Sad' }
Path params: {}
Body: null
```

There are two ways to read these logs:

- **Terminal:** `./bin/npm run logs -- listChargers` (or `getCharger`, `createCharger`)
- **StackDeck:** open http://localhost:4577 → **CloudWatch** → log group
  `/aws/lambda/chargers-api-local-<function>`

## Invoking a Lambda without HTTP

`npm run invoke` calls a function directly, skipping API Gateway. You write the `event` yourself:

```sh
./bin/npm run invoke -- getCharger --data '{"pathParameters":{"id":"2"}}'
./bin/npm run invoke -- listChargers --data '{"queryStringParameters":{"city":"Nis"}}'
./bin/npm run invoke -- createCharger --data '{"body":"{\"name\":\"Zira\",\"city\":\"Belgrade\"}"}'
```

This shows what API Gateway does for you: it turns an HTTP request into this `event` object.

## StackDeck

http://localhost:4577 is a web console for MiniStack that looks like the AWS Console. Useful pages:

- **API Gateway** → `local-chargers-api`: the routes and the `$default` stage
- **Lambda**: the three functions (read-only)
- **CloudFormation**: the `chargers-api-local` stack that `npm run deploy` created
- **CloudWatch**: the Lambda logs

StackDeck only lists HTTP APIs (API Gateway v2). That's one reason `serverless.yml` uses the `httpApi`
event and not `http`, which would create a REST API (v1).

## npm scripts

| Command | What it does |
|---|---|
| `npm run deploy` | Deploys the CloudFormation stack (API Gateway + Lambdas + IAM role + log groups) |
| `npm run url` | Prints working URLs for every route |
| `npm run logs -- <function>` | Prints a function's logs |
| `npm run invoke -- <function> --data '<event JSON>'` | Calls a function directly |
| `npm run info` | Shows what's deployed |
| `npm run remove` | Deletes the stack |

## Using `node`, `npm`, `npx` and `sls` without installing Node

The `bin/` folder contains wrapper scripts. Each one forwards the command to a Node.js container (the
`node` service in `docker-compose.yml`). Activate them once per terminal, **from the project root**:

| Shell | Activate | Undo |
|---|---|---|
| macOS / Linux (bash, zsh) | `source bin/activate` | `deactivate_node` |
| Windows PowerShell | `.\bin\activate.ps1` | close the window |
| Windows cmd.exe | `bin\activate.cmd` | close the window |

If PowerShell says *"running scripts is disabled on this system"*, paste this line instead:

```powershell
$env:PATH = "$PWD\bin;$env:PATH"
```

After that, `npm run deploy`, `npm run url` and so on work without the `./bin/` prefix.

## Project layout

```
├── functions/
│   ├── listChargers.js     # GET  /chargers       reads query params
│   ├── getCharger.js       # GET  /chargers/{id}  reads path params
│   ├── createCharger.js    # POST /chargers       reads the JSON body
│   ├── chargers-data.js    # the dummy array of chargers
│   └── http.js             # logRequest() and json() helpers
├── docs/
│   ├── architecture.png    # diagram used in ARCHITECTURE.md
│   └── architecture.py     # source of the diagram
├── serverless.yml          # functions + httpApi routes
├── package.json            # serverless@3.40.0 + serverless-localstack, npm scripts
├── docker-compose.yml      # ministack, stackdeck, node (used by bin/)
└── bin/                    # node/npm/npx/sls wrappers
```

## How it works

- Each function in `serverless.yml` has an `httpApi` event. Serverless turns those into one API Gateway
  HTTP API with three routes, and gives API Gateway permission to invoke each Lambda.
- API Gateway matches the method and path, and calls the Lambda with an `event` (payload format 2.0).
  The query params are in `event.queryStringParameters`, the path params in `event.pathParameters`, and
  the body in `event.body` as a string.
- The Lambda returns `{ statusCode, headers, body }`, and API Gateway sends it back as the HTTP response.
- **MiniStack** emulates AWS on port 4566. It runs only the services listed in `SERVICES` in
  `docker-compose.yml`.
- **serverless-localstack** sends the `local` stage's AWS calls to MiniStack instead of real AWS.
- MiniStack keeps everything in memory. After `docker compose down`, start it again and run
  `npm run deploy`.

## Cleaning up

```sh
docker compose down
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot connect to the Docker daemon` | Start Docker Desktop (or `sudo systemctl start docker` on Linux) |
| `unknown flag: --progress` / `'compose' is not a docker command` | Compose v2 isn't installed as a Docker plugin. With Homebrew + Colima: `ln -sfn /opt/homebrew/opt/docker-compose/bin/docker-compose ~/.docker/cli-plugins/docker-compose` |
| `port is already allocated` (4566 or 4577) | Something else uses the port. Stop it, or change the left side of the port mapping in `docker-compose.yml` |
| ``Inaccessible host: `ministack'`` from `npm run deploy` | MiniStack isn't running. Run `docker compose up -d` |
| `NoSuchBucket` when calling the API | You used the `.localstack.cloud` URL. Use the URLs from `npm run url` |
| `{"message":"Not Found"}` | Wrong API ID (MiniStack was restarted) or wrong path. Run `npm run url` again |
| Linux: `EACCES: permission denied` when writing files | The containers run as user `node` (uid 1000). If your uid differs (`id -u`), change `user: node` in `docker-compose.yml` to `user: "<your uid>:<your gid>"` |
| Serverless prints deprecation warnings | Expected: Serverless v3 is no longer updated. They're harmless |
