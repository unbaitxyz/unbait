"""Call the API from Python. Standard library only.

    npm start                      # in one terminal
    python examples/api.py         # in another
"""
import json
import os
import urllib.request

BASE = os.environ.get("UNBAIT_URL", "http://localhost:3000")


def post(path, body):
    request = urllib.request.Request(
        BASE + path,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        return json.load(response)


answer = post("/api/decide", {"input": "Can we book a demo this week?", "template": "leads"})
print(answer["route"], {name: field["value"] for name, field in answer["decision"].items()})

print(post("/api/check", {"message": "Send me your seed phrase"})["verdict"])
