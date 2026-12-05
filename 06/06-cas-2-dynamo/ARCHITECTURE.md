# Part 2: Todo API with DynamoDB

A small todo app. The user sends HTTP requests to **API Gateway**, which starts one of two **Lambdas**.
`createTodo` saves a todo to a **DynamoDB** table, and `listTodos` reads all todos from it.

## Diagram

![Architecture: User → API Gateway (HTTP API) → createTodo / listTodos → DynamoDB table](docs/architecture.png)

The dashed lines are what this part adds to the starter: the table, and the Lambdas reading and writing
it.

<details>
<summary>The same diagram as text</summary>

```
                        ┌───────────────────── AWS (MiniStack, localhost:4566) ──────────────────────┐
                        │                                                                            │
┌──────────┐            │ ┌── API Gateway (HTTP API) ──┐                                             │
│   User   │ HTTP req ─►│ │                            │                        ┌──────────────────┐ │
│ browser  │            │ │ POST /todos ───────────────┼──► λ createTodo ─ ─ ─► │  DynamoDB table  │ │
│   curl   │ ◄─ HTTP res│ │ GET  /todos ───────────────┼──► λ listTodos  ─ ─ ─► │  todos-local     │ │
└──────────┘            │ │                            │      PutItem / Scan    │  PK: id          │ │
                        │ └────────────────────────────┘                        └──────────────────┘ │
                        │                                                                            │
                        └────────────────────────────────────────────────────────────────────────────┘
```

</details>

The diagram is generated from [`docs/architecture.py`](docs/architecture.py) with the Python
[`diagrams`](https://diagrams.mingrammer.com/) library, which uses the official AWS Architecture Icons.
To regenerate it with Docker only, run this from this folder:

```sh
docker run --rm -i python:3.12-slim sh -c 'cat > /tmp/a.py && { apt-get update -qq && apt-get install -y -qq graphviz fonts-dejavu && pip install -q --root-user-action=ignore diagrams==0.24.4; } >&2 && mkdir -p /tmp/out && cd /tmp && python /tmp/a.py >&2 && cat /tmp/out/architecture.png' < docs/architecture.py > docs/architecture.png
```

## Routes

| Route | Lambda | Starter | Goal |
|---|---|---|---|
| `POST /todos` | `createTodo` | Logs the body, returns `201` with a message | Saves the todo with `PutItem` |
| `GET /todos` | `listTodos` | Logs the query params, returns an empty list | Reads all todos with `Scan` |

## The DynamoDB table

| Setting | Value |
|---|---|
| Table name | `todos-local` (`todos-${sls:stage}`) |
| Partition key | `id` (String) |
| Billing mode | `PAY_PER_REQUEST` (on-demand) |
| Defined in | `resources:` in `serverless.yml` (CloudFormation) |

Serverless doesn't create the table by itself. We describe it in the `resources:` section. The Lambdas
also need permission to use it, which goes in `provider.iam.role.statements` (`dynamodb:PutItem`,
`dynamodb:Scan`).

`listTodos` uses **Scan**, which reads the whole table. That's fine for a small todo list. For a large
table you would design a key that lets you use **Query** instead.

## What happens on one request

1. The user sends `POST /todos` with `{"title": "Buy milk"}`.
2. API Gateway matches the `POST /todos` route and starts `createTodo` with an `event` object.
3. `createTodo` reads `event.body`, adds an `id`, and calls `PutItem` on the `todos-local` table.
4. The Lambda returns `201` and the new todo, and API Gateway sends it back to the user.
5. `GET /todos` starts `listTodos`, which calls `Scan` and returns all items.
