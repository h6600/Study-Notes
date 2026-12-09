Notes are prepared by Harshal Dhake

<pre>
<a href="#api-development-testing">4. API DEVELOPMENT AND TESTING</a>
│   ├── <a href="#postman">Postman</a>
│   ├── <a href="#swagger-ui-openapi">Swagger UI / OpenAPI</a>
│   ├── <a href="#scalar-api-reference">Scalar API Reference</a>
│   ├── <a href="#bruno">Bruno</a>
│   ├── <a href="#curl">curl</a>
│   └── <a href="#fiddler-everywhere">Fiddler Everywhere</a>
│
</pre>

<a id="api-development-testing"></a>
# 4. API DEVELOPMENT AND TESTING

**Simplest Definition:** API development tools help describe, call, inspect, and verify interfaces between applications.

**How to Explain in an Interview:** I separate API documentation, manual exploration, automated assertions, and traffic inspection because they answer different questions. OpenAPI describes a contract; Swagger UI and Scalar help people read and try it; clients such as Postman, Bruno, and curl send requests; Fiddler helps inspect exchanges. Sending a request successfully is not itself a test of the response's correctness. I add explicit assertions for status, headers, payload, and failure cases. These tools shorten feedback loops, but environment differences, stale contracts, and accidental exposure of credentials can still mislead a team.

**Real-World Analogy or Example:** A menu describes what a restaurant offers, placing an order exercises it, checking the delivered meal tests it, and watching the kitchen helps diagnose delays.

**Implementation Details:**

Prerequisites: an installed .NET 8 SDK. In a new ASP.NET Core Empty project (`dotnet new web --name ApiDemo --framework net8.0`), replace `Program.cs` with this package-free local fixture:

```csharp
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.Run("http://localhost:5080");
```

Run the project locally only when practicing. A healthy response is HTTP 200 with JSON `{"status":"ok"}`. The leaf examples each require an independently available local fixture with that contract, not a public service. Stop the fixture when finished; this is intentionally not an authentication, deployment, or production health-check design.

```mermaid
flowchart LR
    C[OpenAPI contract] --> U[Swagger UI or Scalar]
    U --> A[Local API]
    T[Client plus explicit assertions] --> A
    A --> R[Response]
    R --> V[Validate status and payload]
    P[Traffic inspector] -. observes .-> R
```

<a id="postman"></a>
## Postman

**Simplest Definition:** Postman is an API client and collection-based testing tool for constructing requests and checking responses.

**How to Explain in an Interview:** I use Postman to explore an endpoint, organize related requests, and turn expectations into repeatable collection tests. Variables let the same request target a local or controlled test environment without rewriting every URL. I inspect the response first, then add assertions for the intended contract, including negative cases where useful. Clicking Send only performs an HTTP call; it does not prove correctness. Collections are convenient for collaboration, but hidden environment state, shared credentials, and unreviewed scripts can make results non-reproducible or expose sensitive information.

**Real-World Analogy or Example:** A service claims its health response is 200 with `status` equal to `ok`; a saved Postman test detects a later change to `healthy`.

**Implementation Details:**

Prerequisites: Postman and a local test API at `http://localhost:5080` returning HTTP 200 with `{"status":"ok"}` at `/health`. Create a local collection, set non-secret `baseUrl` to that loopback address, and save **GET** `{{baseUrl}}/health`. In the request's **Scripts → Post-response** area (called **Tests** in older versions), add:

```javascript
pm.test("Health status is successful", function () {
  pm.response.to.have.status(200);
});

pm.test("Health payload matches the contract", function () {
  pm.expect(pm.response.headers.get("Content-Type"))
    .to.include("application/json");
  pm.expect(pm.response.json()).to.have.property("status", "ok");
});
```

Click **Send**, inspect **Test Results**, then run the collection to confirm the saved scripts execute. An invalid JSON response should fail rather than be accepted. Do not equate transport success with passing assertions, and do not sync tokens or production payloads into shared collections.

<a id="swagger-ui-openapi"></a>
## Swagger UI / OpenAPI

**Simplest Definition:** OpenAPI is a machine-readable description of an HTTP API; Swagger UI renders that description as interactive documentation.

**How to Explain in an Interview:** I use OpenAPI to communicate paths, operations, parameters, and response schemas independently of the server implementation. Swagger UI reads that document and provides a convenient interface for exploring it and sending example requests. The document may be generated from application metadata or maintained directly, but it can still drift from real behavior. A Try it out response is useful evidence, not an automated assertion suite. The benefit is discoverable contracts and tooling reuse; the tradeoff is keeping documentation accurate and controlling exposure of interactive endpoints.

**Real-World Analogy or Example:** A contract states that `/health` returns an object containing a required status string; Swagger UI turns that contract into a browsable operation.

**Implementation Details:**

Prerequisites: an already-configured local Swagger UI instance able to load a local OpenAPI file, plus a local fixture at port 5080 for **Try it out**. Save this as `openapi.yaml` and configure the local UI's document URL to serve it:

```yaml
openapi: 3.0.3
info:
  title: Local Health API
  version: 1.0.0
servers:
  - url: http://localhost:5080
paths:
  /health:
    get:
      responses:
        '200':
          description: Healthy
          content:
            application/json:
              schema:
                type: object
                required: [status]
                properties:
                  status:
                    type: string
                    enum: [ok]
```

Expand **GET /health**, inspect its schema, then use **Try it out → Execute** against the local fixture. If the UI is on another origin, browser CORS rules may block the call even though the document renders. OpenAPI does not implement routes, and Swagger UI does not automatically validate every response against every schema. No Swagger-specific package is required merely to author the document.

<a id="scalar-api-reference"></a>
## Scalar API Reference

**Simplest Definition:** Scalar API Reference renders OpenAPI documents into readable, interactive API documentation with a request client.

**How to Explain in an Interview:** I use Scalar when a project wants an alternative OpenAPI documentation experience with readable operations, schemas, and request examples. Like Swagger UI, it consumes a contract rather than implementing the backend. I verify the document source, server selection, and security settings before treating an interactive request as representative. It is useful for developer onboarding and manual exploration, but it does not replace integration tests or guarantee that the server follows its schema. Choosing it is mainly a documentation and workflow decision, not a change to HTTP behavior.

**Real-World Analogy or Example:** Two different readers can display the same technical manual. Switching from Swagger UI to Scalar should not require changing the API's actual routes.

**Implementation Details:**

Prerequisites: an already-hosted local Scalar API Reference configured to load a local OpenAPI document. No particular .NET integration package is assumed. The artifact it reads can be this complete `openapi.json`:

```json
{
  "openapi": "3.0.3",
  "info": { "title": "Local Health API", "version": "1.0.0" },
  "servers": [{ "url": "http://localhost:5080" }],
  "paths": {
    "/health": {
      "get": {
        "responses": {
          "200": {
            "description": "Healthy",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "required": ["status"],
                  "properties": {
                    "status": { "type": "string", "enum": ["ok"] }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}
```

Serve this file through the local documentation host and select **GET /health** in Scalar. Inspect the response schema and request example. With a matching local fixture running, open its request client and send the request; compare the returned payload manually. Cross-origin calls still need appropriate CORS settings. Merely displaying this document requires neither a database nor a cloud account, and a 200 response is not a schema assertion.

<a id="bruno"></a>
## Bruno

**Simplest Definition:** Bruno is an API client that stores collections as local, text-based files suitable for version control.

**How to Explain in an Interview:** I use Bruno when I want API requests and their tests reviewed alongside application changes in ordinary repository diffs. A collection holds request definitions, variables, and scripts, so teammates can reproduce an investigation without relying on screenshots. I still distinguish sending a request from checking its response: assertions make the expected behavior explicit. File-based collaboration fits offline-first workflows well, but local files can still contain secrets, and environment assumptions can still break reproducibility. I keep sensitive values out of committed collections and document required test fixtures.

**Real-World Analogy or Example:** A pull request changes an API response and updates the corresponding `.bru` assertion, allowing reviewers to see both changes together.

**Implementation Details:**

Prerequisites: Bruno and a local API returning HTTP 200 with `{"status":"ok"}` from `/health` on port 5080. Use **Create Collection**, create a GET request, and save it as `Health.bru`. Its request and test contents are:

```text
meta {
  name: Local health
  type: http
  seq: 1
}

get {
  url: http://localhost:5080/health
  body: none
  auth: none
}

tests {
  test("health contract", function () {
    expect(res.getStatus()).to.equal(200);
    expect(res.getBody()).to.have.property("status", "ok");
  });
}
```

Open the saved request and run it; inspect its test results as well as the response pane. Use Bruno's generated collection metadata rather than treating one `.bru` file as a complete collection directory. This fixture intentionally has no authentication. In real collections, use appropriate secret handling and review exported files before committing.

<a id="curl"></a>
## curl

**Simplest Definition:** curl is a command-line client for transferring data using protocols including HTTP.

**How to Explain in an Interview:** I use curl for small, reproducible HTTP calls, especially when I want to isolate an API from a browser or GUI client. It makes the method, headers, body, and destination visible in a command that can be shared after removing secrets. Its exit code primarily describes transfer success unless options change how HTTP errors are handled. I add explicit checks for expected status and content in scripts. curl is lightweight and widely available, but shell quoting, binary selection, and incomplete assertions can cause misleading results.

**Real-World Analogy or Example:** A GUI client fails; a minimal loopback curl request helps determine whether the API itself responds before investigating the GUI's configuration.

**Implementation Details:**

Prerequisites: `curl.exe`, PowerShell, and a local API returning JSON `{"status":"ok"}` with HTTP 200 from `/health` on port 5080. Use the executable name because Windows PowerShell may alias `curl` to a different command:

```powershell
$lines = & curl.exe --silent --show-error --fail-with-body `
    --max-time 5 --write-out "`n%{http_code}" `
    "http://localhost:5080/health"
if ($LASTEXITCODE -ne 0) { throw "HTTP transfer failed" }
$text = $lines -join "`n"
$split = $text.LastIndexOf("`n")
if ($split -lt 0) { throw "Missing response status" }
$body = $text.Substring(0, $split) | ConvertFrom-Json
$status = $text.Substring($split + 1).Trim()
if ($status -ne "200" -or $body.status -ne "ok") {
    throw "Health contract failed"
}
"Health contract passed"
```

`--fail-with-body` requires curl 7.76.0 or later. A successful transfer alone can include an unexpected redirect or payload, which is why the script checks both status and JSON. Do not use certificate-verification bypasses as a default solution for HTTPS issues.

<a id="fiddler-everywhere"></a>
## Fiddler Everywhere

**Simplest Definition:** Fiddler Everywhere is a web-debugging proxy and HTTP inspection tool for examining request and response traffic.

**How to Explain in an Interview:** I use Fiddler Everywhere when I need to see what a client actually sent and what came back, rather than only the application's interpretation. Inspecting headers, status codes, timings, and bodies helps diagnose missing authentication, unexpected redirects, or serialization issues. Its request-composition features can replay a controlled local request, but replaying is not the same as asserting correctness. Proxy capture requires the client to use that proxy, and HTTPS inspection involves trusted certificates. The visibility is valuable, but captured traffic and certificate trust require careful handling.

**Real-World Analogy or Example:** A client reports an authorization failure; the captured request reveals that its expected header was never sent.

**Implementation Details:**

Prerequisites: Fiddler Everywhere and a local fixture returning HTTP 200 with `{"status":"ok"}` from `/health` on port 5080. In **Composer**, create a GET request with URL `http://localhost:5080/health` and header `Accept: application/json`. The corresponding wire artifact is:

```http
GET /health HTTP/1.1
Host: localhost:5080
Accept: application/json

```

Send from Composer and inspect response status, headers, and body. For capture practice, enable capture only for an authorized local test client configured to use Fiddler's shown proxy address; loopback bypass rules may otherwise hide traffic. HTTP here needs no HTTPS trust changes. Do not enable broad system capture or install interception certificates merely to follow this example. Fiddler may change transfer timing, and stored sessions may contain cookies or personal data; avoid sharing them unredacted.
