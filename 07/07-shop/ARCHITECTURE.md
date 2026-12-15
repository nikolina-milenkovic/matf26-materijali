# Lesson 07: shop products in DynamoDB, then a shop page in S3

One folder for the whole lesson. Part 1 builds the products API on DynamoDB; part 2 puts a web page for it
into S3 and lets the page call the API.

## Part 1: Shop products in DynamoDB, from questions to keys

A shop API (two routes, three Lambdas) on top of a **DynamoDB** table. The design starts from the
questions, not from the data: first we list what the shop asks, then we pick keys that answer each
question with a **Query**. A question no key covers becomes a **Scan**.

### Diagram

![Architecture: User → API Gateway → listProducts / getProduct → DynamoDB; seedProducts fills the table](docs/architecture-part1.png)

<details>
<summary>The same diagram as text</summary>

```
                        ┌───────────────────────── AWS (MiniStack, localhost:4566) ──────────────────────────┐
                        │                                                                                    │
┌──────────┐            │ ┌── API Gateway (HTTP API) ───────┐                        ┌─────────────────────┐ │
│   User   │ HTTP req ─►│ │ GET /products ──────────────────┼──► λ listProducts ─ ─► │  DynamoDB table     │ │
│ browser  │            │ │ GET /products/{category}/{id} ──┼──► λ getProduct   ─ ─► │  products-local     │ │
│   curl   │ ◄─ HTTP res│ └─────────────────────────────────┘                        │  PK: category       │ │
└──────────┘            │                                                            │  SK: productId      │ │
┌──────────┐            │                                                            │  GSI                │ │
│   You    │ invoke ───►│ ──────────────────────────────────────► λ seedProducts ─ ─►│  CategoryPriceIndex │ │
└──────────┘            │                                          BatchWriteItem    └─────────────────────┘ │
                        └────────────────────────────────────────────────────────────────────────────────────┘
```

</details>

### Access patterns first

Lecture 04, section 7: write down every question, then derive the keys.

| # | Question (access pattern) | Key that answers it | Operation |
|---|---|---|---|
| 1 | All products in a category | table PK = `category` | `Query` |
| 2 | One product, when the app knows its category | table PK = `category`, SK = `productId` | `GetItem` |
| 3 | Products in a category up to a price | GSI PK = `category`, SK = `price` | `Query` with `price <= :max` |
| 4 | All products, or all cheap products in the shop | none | `Scan` (+ filter) |

Question 4 has no key, so it reads the whole table. That's fine for 7 products, an admin script or a
one-off migration. If it were a frequent question on a big table, the model would be wrong for it.

### The DynamoDB table

| Setting | Value |
|---|---|
| Table name | `products-local` (`products-${sls:stage}`) |
| Partition key | `category` (String) |
| Sort key | `productId` (String) |
| GSI | `CategoryPriceIndex`: partition key `category`, sort key `price` (Number), all attributes projected |
| Billing mode | `PAY_PER_REQUEST` (on-demand) |
| Defined in | `resources:` in `serverless.yml` (CloudFormation) |

Why these keys:

- **`category` as partition key** groups a category's products in one partition, so question 1 reads only
  them. A category with most of the shop's products would be a hot partition at a big scale, but not at
  this size.
- **`productId` as sort key** makes the primary key unique. With `category` alone, the second product in
  `groceries` would overwrite the first.
- **`price` as the GSI sort key** keeps each category's products ordered by price, so "up to 10" is a key
  condition. A `FilterExpression` would read the whole category first and drop items afterwards.

Every write to the table also writes the GSI copy, and you pay for both. A GSI can be added later, but a
different primary key means a new table and a data migration.

### What happens on one request

1. The user sends `GET /products?category=groceries&maxPrice=10`.
2. API Gateway matches the `GET /products` route and starts `listProducts` with an `event` object.
3. `listProducts` sees both `category` and `maxPrice` and sends a `Query` to `CategoryPriceIndex`:
   `category = "groceries" AND price <= 10`.
4. DynamoDB hashes `"groceries"`, goes straight to that partition and reads only the matching range: 2
   items read, 2 returned.
5. The Lambda returns `200` with `count`, `scannedCount` and the products, and API Gateway sends it back.

## Part 2: A shop page in S3 that calls our API

Two kinds of requests come from the same browser. **Files**: the browser fetches `index.html`, `style.css`
and `app.js` from an S3 bucket set up as a static website; no Lambda runs. **Data**: `app.js` calls
`GET /products` on API Gateway, exactly as `curl` did in part 1. Because the page and the API have different
origins, the browser only lets the page read the answer when API Gateway adds an
`Access-Control-Allow-Origin` header for the page's origin (CORS).

### Diagram

![Architecture: browser → S3 website for the files; browser → API Gateway (CORS) → listProducts → DynamoDB](docs/architecture-part2.png)

<details>
<summary>The same diagram as text</summary>

```
                         ┌──────────────────────────── AWS (MiniStack, localhost:4566) ─────────────────────────┐
                         │                                                                                      │
┌───────────┐  GET files │ ┌──────────────────────────────┐                                                     │
│  Browser  │ ──────────►│ │ S3 bucket products-web-local │ ◄──── PutObject ───── You: npm run upload           │
│ MATF shop │ ◄──────────│ │ static website, public read  │                                                     │
│   page    │  index.html│ └──────────────────────────────┘                                                     │
│           │  app.js    │                                                                                      │
│           │            │ ┌── API Gateway (HTTP API) ──────┐                       ┌─────────────────────┐     │
│           │ fetch ────►│ │ GET /products                  │ ──► λ listProducts ─ ►│ DynamoDB table      │     │
│           │ Origin: …  │ │ CORS: allowedOrigins = the     │      Scan / Query     │ products-local      │     │
│           │ ◄──────────│ │ page's origin                  │                       │ GSI CategoryPrice…  │     │
└───────────┘ Access-    │ └────────────────────────────────┘                       └─────────────────────┘     │
              Control-   │                                                                                      │
              Allow-Origin                                                                                      │
                         └──────────────────────────────────────────────────────────────────────────────────────┘
```

</details>

### What this part adds

| Resource | Type | Why |
|---|---|---|
| `WebBucket` | `AWS::S3::Bucket` with `WebsiteConfiguration` | Holds and serves the page's files |
| `WebBucketPolicy` | `AWS::S3::BucketPolicy` | Resource-based policy: anyone may read the files, nobody may change them |
| `provider.httpApi.cors` | CORS configuration of the HTTP API | API Gateway adds `Access-Control-Allow-Origin` for the page's origin |
| `scripts/upload-web.js` | not a resource: a script | Puts `web/*` into the bucket with the right `ContentType` |

### Two policies, two directions

| | Lambda role (`provider.iam`) | Bucket policy (`WebBucketPolicy`) |
|---|---|---|
| Kind (lecture 02) | identity-based | resource-based |
| Sits on | the Lambdas' role | the bucket |
| Answers | "What may this Lambda do?" | "Who may use me?" |
| Has a `Principal`? | no | yes: `"*"` |
| Allows | DynamoDB reads and writes on one table | `s3:GetObject` on the bucket's files |

### What happens on one search

1. The user opens `.../index.html?api=http://<id>.execute-api.localhost:4566`. The browser gets
   `index.html`, `style.css` and `app.js` from the bucket.
2. The user picks *Groceries* and a max price of 10. `app.js` calls
   `GET http://<id>.execute-api.localhost:4566/products?category=groceries&maxPrice=10`, and the browser adds
   `Origin: http://products-web-local.s3-website.localhost:4566`.
3. API Gateway runs `listProducts`, which queries `CategoryPriceIndex` as in part 1.
4. API Gateway sees that the origin is in `allowedOrigins` and adds `Access-Control-Allow-Origin` to the
   answer.
5. The browser lets `app.js` read the JSON, and the page shows 2 products and `2 returned, 2 read by
   DynamoDB`.

The diagram is generated from [`docs/architecture.py`](docs/architecture.py) the same way as in lesson 06,
part 2.
