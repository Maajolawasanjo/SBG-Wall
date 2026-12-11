# SBG Wall by Ma'ajo Lawasanjo (@Maajolawasanjo), Technical Lead, AWS Student Builder Group, NUTM. MIT licence: keep this notice when you fork.
import json
import os
import time
import uuid

import boto3

# Set TABLE_NAME in the Lambda environment variables (for example: sbg-wall)
table = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])

TAGS = {"AI", "Fintech", "Health", "Agriculture", "Education", "Other"}
REACTIONS = {"fire", "clap", "bulb"}

HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
}


def reply(status, body=None):
    return {
        "statusCode": status,
        "headers": HEADERS,
        # DynamoDB returns numbers as Decimal, so convert them for JSON
        "body": json.dumps(body, default=int) if body is not None else "",
    }


def read_body(event):
    try:
        return json.loads(event.get("body") or "{}")
    except json.JSONDecodeError:
        return None


def lambda_handler(event, context):
    method = (
        event.get("requestContext", {}).get("http", {}).get("method")
        or event.get("httpMethod")
    )
    route = event.get("routeKey", "")          # for example "POST /entries/{id}/react"
    entry_id = (event.get("pathParameters") or {}).get("id")

    if method == "OPTIONS":
        return reply(204)

    # GET /entries: read the whole wall
    if method == "GET":
        items = table.scan(Limit=200)["Items"]
        items.sort(key=lambda i: i["createdAt"], reverse=True)
        return reply(200, items)

    # POST /entries/{id}/react: add or remove one reaction
    if method == "POST" and entry_id and route.endswith("/react"):
        data = read_body(event)
        if data is None:
            return reply(400, {"error": "Body must be valid JSON"})
        kind = data.get("reaction")
        action = data.get("action", "add")
        if kind not in REACTIONS:
            return reply(400, {"error": "Reaction must be fire, clap or bulb"})
        if action not in ("add", "remove"):
            return reply(400, {"error": "Action must be add or remove"})
        step = 1 if action == "add" else -1
        # never create a phantom entry, and never let a counter drop below zero
        condition = "attribute_exists(id)" if step == 1 else "attribute_exists(id) AND #r > :zero"
        values = {":step": step} if step == 1 else {":step": step, ":zero": 0}
        try:
            result = table.update_item(
                Key={"id": entry_id},
                UpdateExpression="ADD #r :step",   # ADD creates the counter if it does not exist yet
                ExpressionAttributeNames={"#r": kind},
                ExpressionAttributeValues=values,
                ConditionExpression=condition,
                ReturnValues="ALL_NEW",
            )
            return reply(200, result["Attributes"])
        except table.meta.client.exceptions.ConditionalCheckFailedException:
            current = table.get_item(Key={"id": entry_id}).get("Item")
            if current is None:
                return reply(404, {"error": "Entry not found"})
            return reply(200, current)             # already at zero: nothing to remove

    # POST /entries: add a new entry
    if method == "POST":
        data = read_body(event)
        if data is None:
            return reply(400, {"error": "Body must be valid JSON"})

        name = str(data.get("name", "")).strip()[:40]
        idea = str(data.get("idea", "")).strip()[:140]
        tag = data.get("tag") if data.get("tag") in TAGS else "Other"
        if not name or not idea:
            return reply(400, {"error": "Both name and idea are required"})

        item = {
            "id": str(uuid.uuid4()),
            "name": name,
            "idea": idea,
            "tag": tag,
            "fire": 0,
            "clap": 0,
            "bulb": 0,
            "createdAt": int(time.time() * 1000),
        }
        table.put_item(Item=item)
        return reply(201, item)

    return reply(405, {"error": "Method not allowed"})
