from boto3.dynamodb.conditions import Key

from functions.db import table
from functions.responses import json_response
from functions.towns import normalize_town


def handler(event, context):
    # TODO: read ?town=... from event["queryStringParameters"] (it is None when there are no parameters)
    #       and normalize it exactly the way sync_chargers did when writing.
    # TODO: Query the table's GSI for that town. Not a Scan: it would read the whole table.
    # TODO: return json_response(200, {...}) with the chargers and how many there are
    town = normalize_town((event.get("queryStringParameters") or {}).get("town"))
    if not town:
        return json_response(400, {"error": "Add ?town= <town name> to the address, for example ?town=Beograd"})

    verified_only = (event.get("queryStringParameters") or {}).get("verified") == "true"

    if verified_only:
        result = table.query(IndexName="TownVerifiedIndex", KeyConditionExpression=(Key("town").eq(town) & Key("verifiedStatus").eq("verified")))
    else:
        result = table.query(IndexName="TownIndex", KeyConditionExpression=Key("town").eq(town))
        
    print(f"Town {town!r} Count: {result['Count']}, ScannedCount: {result['ScannedCount']}")
    return json_response(200, {"town": town, "count": result["Count"], "chargers": result["Items"]})