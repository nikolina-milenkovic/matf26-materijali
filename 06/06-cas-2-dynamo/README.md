# Todo API with DynamoDB

A small todo app: an **HTTP API** in API Gateway with two routes, each connected to its own **Lambda**.
`createTodo` saves a todo to a **DynamoDB** table, and `listTodos` reads all todos from it.

Everything runs on **[MiniStack](https://github.com/ministackorg/ministack)**, a free local AWS emulator
in Docker, and is deployed with **Serverless Framework v3**. Nothing goes to a real AWS account.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the diagram.

| Route | Lambda | What it does |
|---|---|---|
| `POST /todos` | `createTodo` | Saves `{ id, title, done }` with `PutItem`, returns `201` and the todo |
| `GET /todos` | `listTodos` | Reads all todos with `Scan`, returns them as a JSON array |

## Prerequisites

- **Docker** with Compose v2 (`docker compose version` should work)
  - macOS / Windows: [Docker Desktop](https://www.docker.com/products/docker-desktop/)
  - Linux: Docker Engine + the `docker-compose-plugin` package

You don't need Node.js, npm, the AWS CLI or an AWS account.

## Quick start

1. Start MiniStack (`localhost:4566`) and StackDeck, a web console for it (`localhost:4577`):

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
   POST http://6c676d43.execute-api.localhost:4566/todos
   GET http://6c676d43.execute-api.localhost:4566/todos
   ```

   The API ID (`6c676d43` above) is new every time MiniStack starts, so copy yours from this output.

> `npm run deploy` also prints URLs ending in `.localhost.localstack.cloud`. MiniStack doesn't answer on
> those (you get `NoSuchBucket`). Use the URLs from `npm run url`.

## Calling the API

```sh
API=http://6c676d43.execute-api.localhost:4566   # use your own ID

curl -X POST "$API/todos" \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy milk"}'

curl "$API/todos"
```

Responses:

```
{"id":"59633f63-a6a9-42dc-863a-68a215c379cb","title":"Buy milk","done":false}
[{"id":"59633f63-a6a9-42dc-863a-68a215c379cb","title":"Buy milk","done":false}]
```

## Seeing what the Lambdas print

```sh
./bin/npm run logs -- createTodo
./bin/npm run logs -- listTodos
```

```
INFO	Body: {"title":"Buy milk"}
INFO	Found todos: 1
```

The same logs are in StackDeck: http://localhost:4577 → **CloudWatch** →
`/aws/lambda/todo-api-local-createTodo`.

## StackDeck

http://localhost:4577 looks like the AWS Console. In this part the most useful pages are:

- **API Gateway** → `local-todo-api`: the two routes
- **DynamoDB** → `todos-local`: the table and the saved items
- **CloudFormation**: the `todo-api-local` stack
- **CloudWatch**: the Lambda logs

## npm scripts

| Command | What it does |
|---|---|
| `npm run deploy` | Deploys the CloudFormation stack |
| `npm run url` | Prints working URLs for every route |
| `npm run logs -- <function>` | Prints a function's logs |
| `npm run invoke -- <function> --data '<event JSON>'` | Calls a function directly, without HTTP |
| `npm run info` | Shows what's deployed |
| `npm run remove` | Deletes the stack |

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
│   ├── createTodo.js       # POST /todos  PutItem into the table
│   └── listTodos.js        # GET  /todos  Scan the table
├── docs/
│   ├── architecture.png    # diagram used in ARCHITECTURE.md
│   └── architecture.py     # source of the diagram
├── serverless.yml          # functions, httpApi routes, IAM permissions, DynamoDB table
├── package.json            # AWS SDK (dependencies), serverless + serverless-localstack (devDependencies)
├── docker-compose.yml      # ministack (with dynamodb), stackdeck, node (used by bin/)
└── bin/                    # node/npm/npx/sls wrappers
```

## How it works

- Each function in `serverless.yml` has an `httpApi` event. Serverless turns them into one API Gateway
  HTTP API with two routes.
- The table is defined in `resources:` as plain CloudFormation (`AWS::DynamoDB::Table`, partition key
  `id`). Serverless doesn't create tables by itself.
- `provider.iam.role.statements` lets the Lambdas call `dynamodb:PutItem` and `dynamodb:Scan` on that
  table, and only that. Without it, the calls fail with `AccessDeniedException` on real AWS.
- `provider.environment.TABLE_NAME` passes the table name to the code as `process.env.TABLE_NAME`.
- The code talks to DynamoDB with the AWS SDK v3. We install it like any npm package:
  `npm install @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb`. It goes into `dependencies`, while the
  tools (`serverless`, `serverless-localstack`) are in `devDependencies`.
- `serverless deploy` zips the project with the `dependencies` from `node_modules`, and leaves out the
  `devDependencies`. The zip is about 3 MB. (Real AWS Lambda already has the SDK built in, but MiniStack
  doesn't, so we bring our own. It works the same on both.)
- **MiniStack** emulates AWS on port 4566. It runs only the services in `SERVICES` in
  `docker-compose.yml`.
- **serverless-localstack** sends the `local` stage's AWS calls to MiniStack instead of real AWS.
- MiniStack keeps everything in memory. After `docker compose down`, start it again and run
  `npm run deploy`. Data in DynamoDB is lost too.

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
| `Cannot find package '@aws-sdk/client-dynamodb'` | The SDK isn't in the zip. Run `npm install`, check that `@aws-sdk/client-dynamodb` and `@aws-sdk/lib-dynamodb` are under `dependencies` (not `devDependencies`) in `package.json`, then `npm run deploy` |
| Serverless prints deprecation warnings | Expected: Serverless v3 is no longer updated. They're harmless |
