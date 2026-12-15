from diagrams import Diagram, Cluster, Edge
from diagrams.aws.network import APIGateway
from diagrams.aws.compute import Lambda
from diagrams.aws.database import Dynamodb
from diagrams.aws.storage import S3
from diagrams.onprem.client import User, Client

graph = {"pad": "0.4", "nodesep": "0.9", "ranksep": "1.8", "fontsize": "22", "splines": "spline"}
node = {"fontsize": "13"}
edge = {"fontsize": "13"}

with Diagram("07 · Part 2: A shop page in S3 that calls our API (CORS)", filename="/tmp/out/architecture-part2",
             show=False, direction="LR", outformat="png",
             graph_attr=graph, node_attr=node, edge_attr=edge):
    browser = Client("Browser\nMATF shop page")
    you = User("You\nnpm run upload")

    with Cluster("AWS (locally: MiniStack, localhost:4566)", graph_attr={"fontsize": "15"}):
        bucket = S3("S3 bucket\nproducts-web-local\nstatic website\npublic read (bucket policy)")
        api = APIGateway("API Gateway\nHTTP API\nCORS: the page's origin")
        list_fn = Lambda("listProducts")
        table = Dynamodb("DynamoDB table\nproducts-local\nGSI CategoryPriceIndex")

    you >> Edge(label="PutObject\nindex.html, app.js, style.css", color="#232F3E") >> bucket
    browser >> Edge(label="GET /index.html, /app.js", color="#7AA116") >> bucket
    browser >> Edge(label="fetch GET /products\nOrigin: …s3-website…\n◄ Access-Control-Allow-Origin", dir="both", color="#E7157B") >> api
    api >> Edge(label="GET /products", color="#E7157B") >> list_fn
    list_fn >> Edge(label="Scan / Query", style="dashed", color="#3334B9") >> table
