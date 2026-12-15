from diagrams import Diagram, Cluster, Edge
from diagrams.aws.network import APIGateway
from diagrams.aws.compute import Lambda
from diagrams.aws.database import Dynamodb
from diagrams.onprem.client import User

graph = {"pad": "0.4", "nodesep": "0.9", "ranksep": "1.8", "fontsize": "22", "splines": "spline"}
node = {"fontsize": "13"}
edge = {"fontsize": "13"}

with Diagram("07 · Part 1: Shop products in DynamoDB, from questions to keys", filename="/tmp/out/architecture-part1",
             show=False, direction="LR", outformat="png",
             graph_attr=graph, node_attr=node, edge_attr=edge):
    user = User("User\nbrowser / curl")
    you = User("You\nnpm run invoke")

    with Cluster("AWS (locally: MiniStack, localhost:4566)", graph_attr={"fontsize": "15"}):
        api = APIGateway("API Gateway\nHTTP API")
        list_fn = Lambda("listProducts")
        get_fn = Lambda("getProduct")
        seed_fn = Lambda("seedProducts")
        table = Dynamodb("DynamoDB table\nproducts-local\nPK: category · SK: productId\nGSI CategoryPriceIndex:\ncategory · price")

    user >> Edge(label="HTTP request\n◄ response", dir="both", color="#232F3E") >> api
    api >> Edge(label="GET /products", color="#E7157B") >> list_fn
    api >> Edge(label="GET /products/{category}/{id}", color="#E7157B") >> get_fn
    you >> Edge(label="invoke", color="#E7157B") >> seed_fn
    list_fn >> Edge(label="Scan / Query / Query on GSI", style="dashed", color="#3334B9") >> table
    get_fn >> Edge(label="GetItem", style="dashed", color="#3334B9") >> table
    seed_fn >> Edge(label="BatchWriteItem", style="dashed", color="#3334B9") >> table
