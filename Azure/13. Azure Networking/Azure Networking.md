Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-networking">13. Azure Networking</a>
│   ├── <a href="#virtual-network">Virtual Network</a>
│   ├── <a href="#subnets">Subnets</a>
│   ├── <a href="#nsg">NSG</a>
│   ├── <a href="#private-endpoints">Private Endpoints</a>
│   └── <a href="#load-balancer">Load Balancer</a>
│
</pre>

> **Scope:** Read-only inspection examples for synthetic, existing resources using Azure CLI and PowerShell. No network resources or security rules were created or changed. Commands require the intended tenant/subscription and inspection permissions. Service networking capabilities and supported SKUs must be checked separately.

<a id="azure-networking"></a>
# 13. Azure Networking

**Simplest Definition:** Azure networking connects resources and controls the paths through which clients and services communicate.

**How to Explain in an Interview:** I troubleshoot networking as a path: name resolution, destination address, routing, security filtering, transport connectivity, and then application authentication. A virtual network, NSG, private endpoint, and load balancer solve different parts of that path. Private connectivity does not replace authorization, and successful DNS resolution does not prove a service is reachable. The trade-off is isolation versus operational complexity. Address planning, outbound access, hybrid routes, and DNS ownership need to be designed together rather than added only after the application starts failing.

**Real-World Analogy or Example:** A city needs addresses, roads, traffic rules, and building access controls; fixing one does not automatically repair the others.

**Implementation Details:** Use the intended service hostname from the same environment as the failing workload. A developer laptop may have different DNS and routes.

```powershell
if (-not $env:SERVICE_HOST) { throw 'SERVICE_HOST is required.' }
Resolve-DnsName -Name $env:SERVICE_HOST -ErrorAction Stop
$connection = Test-NetConnection -ComputerName $env:SERVICE_HOST -Port 443
if (-not $connection.TcpTestSucceeded) {
    throw 'TCP connection failed; inspect DNS, routes, and filtering.'
}
```

```mermaid
flowchart LR
    C[Client] --> DNS[Resolve service name]
    DNS --> R[Select route]
    R --> N[Evaluate network controls]
    N --> T[Establish TCP / TLS]
    T --> A[Authenticate and authorize application request]
```

A TCP test does not validate TLS certificates or application permissions.

---

<a id="virtual-network"></a>
## Virtual Network

**Simplest Definition:** A virtual network is a private address space that connects supported Azure resources through defined subnets and routes.

**How to Explain in an Interview:** A VNet gives resources an address and connectivity boundary, but I still configure filtering, DNS, and routing. Peering can connect networks without making peering transitively connect every other network. Hybrid access needs a suitable VPN or ExpressRoute design, and overlapping address ranges can make connectivity difficult. The trade-off is flexibility versus planning effort. I reserve address space for growth and distinguish resources actually deployed into a VNet from managed services accessed through integration, service endpoints, or Private Link.

**Real-World Analogy or Example:** A private industrial campus has its own roads and addresses, but separate gates and route plans determine who can enter and where they can travel.

**Implementation Details:** Inspect the declared address spaces and peering state.

```powershell
az network vnet show --resource-group rg-study --name vnet-study --query "{addressSpaces:addressSpace.addressPrefixes,dnsServers:dhcpOptions.dnsServers}" --output json
if ($LASTEXITCODE -ne 0) { throw 'VNet inspection failed.' }
az network vnet peering list --resource-group rg-study --vnet-name vnet-study --query "[].{name:name,state:peeringState,remote:remoteVirtualNetwork.id}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Peering inspection failed.' }
```

A connected peering state does not establish that NSGs, user-defined routes, firewalls, or private DNS allow the intended application flow. Plan explicit outbound connectivity rather than relying on implicit platform defaults.

---

<a id="subnets"></a>
## Subnets

**Simplest Definition:** A subnet divides a virtual network's address space into a range used by particular resources or services.

**How to Explain in an Interview:** I use subnets to organize network placement, delegate supported services, and apply route tables or NSGs at a useful boundary. A subnet alone does not isolate traffic because default rules may allow communication across the VNet. Address sizing needs to include platform-reserved addresses and the scaling requirements of the hosted service. The trade-off is tighter organization versus address fragmentation. I also verify service-specific minimum sizes and dedicated-subnet requirements instead of assuming a small subnet that fits today's instances will support tomorrow's scale.

**Real-World Analogy or Example:** A campus divides land into departments, but drawing a boundary on a map does not build a locked gate.

**Implementation Details:** Inspect subnet delegation, associated controls, and prefixes before diagnosing capacity or reachability.

```powershell
az network vnet subnet show --resource-group rg-study --vnet-name vnet-study --name snet-app --query "{prefix:addressPrefix,prefixes:addressPrefixes,delegations:delegations[].serviceName,nsg:networkSecurityGroup.id,routeTable:routeTable.id}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Subnet inspection failed.' }
```

| Example IPv4 subnet | Total addresses | Reserved by Azure | Remaining before service-specific use |
|---|---:|---:|---:|
| `/24` | 256 | 5 | 251 |
| `/27` | 32 | 5 | 27 |

Azure reserves the first four and last IPv4 addresses of a normal subnet. Managed services can consume additional addresses and require larger ranges. Subnet delegation and a service endpoint are different configuration features.

---

<a id="nsg"></a>
## NSG

**Simplest Definition:** A network security group filters network traffic using ordered allow and deny rules.

**How to Explain in an Interview:** NSGs provide stateful layer-three and layer-four filtering based on properties such as source, destination, protocol, and port. Lower numeric priority is evaluated first, and effective access may depend on both subnet and NIC associations. They do not inspect application ownership rules or replace a web application firewall. The trade-off is useful traffic segmentation versus rule-management complexity. I review effective rules, defaults, and existing flows rather than assuming a rule added to one NSG immediately changes every established connection.

**Real-World Analogy or Example:** A gatekeeper allows vehicles from certain roads to enter selected gates, but does not inspect the legal content of every package inside.

**Implementation Details:** Compare explicitly configured rules with platform defaults.

```powershell
az network nsg show --resource-group rg-study --name nsg-app --query "{custom:securityRules[].{name:name,priority:priority,access:access,direction:direction},defaults:defaultSecurityRules[].{name:name,priority:priority,access:access}}" --output json
if ($LASTEXITCODE -ne 0) { throw 'NSG inspection failed.' }
az network nic list-effective-nsg --resource-group rg-study --name nic-study --output json
if ($LASTEXITCODE -ne 0) { throw 'Effective NSG inspection failed.' }
```

The NIC command applies where a supported NIC and associated running workload exist; many PaaS resources do not expose an equivalent customer NIC. Default VNet access and the `VirtualNetwork` service tag can be broader than a single subnet. NSGs are stateful, so existing connections may persist after rule changes.

---

<a id="private-endpoints"></a>
## Private Endpoints

**Simplest Definition:** A private endpoint gives a supported service a private IP connection in your virtual network through Azure Private Link.

**How to Explain in an Interview:** Private endpoints let clients reach a specific service resource through private addressing. I configure the endpoint's approval, service subresource, DNS, and client route together. The service's public endpoint is not automatically disabled, and data authorization still applies. The trade-off is stronger network isolation versus DNS and connectivity complexity, especially across peered networks or on-premises environments. I also distinguish an inbound private endpoint from App Service outbound VNet integration and from a service endpoint, which still targets the service's public endpoint.

**Real-World Analogy or Example:** A dedicated staff entrance leads to one department, but the public entrance may remain open and employees still need a valid badge.

**Implementation Details:** For a Blob private endpoint, inspect approval and resolve the ordinary Blob hostname from the workload's network.

```powershell
az network private-endpoint show --resource-group rg-study --name pe-storage --query "{connections:privateLinkServiceConnections[].privateLinkServiceConnectionState.status,nics:networkInterfaces[].id}" --output json
if ($LASTEXITCODE -ne 0) { throw 'Private endpoint inspection failed.' }
Resolve-DnsName -Name 'ststudyunique123.blob.core.windows.net' -ErrorAction Stop
```

Expect the service name to resolve through the appropriate private DNS configuration to the intended private IP. Do not hard-code that IP into SDK endpoints: preserve the service hostname for TLS and supported addressing. Blob and other storage subresources can require distinct endpoints and DNS zones.

---

<a id="load-balancer"></a>
## Load Balancer

**Simplest Definition:** Azure Load Balancer distributes supported network flows across healthy backend instances at the transport layer.

**How to Explain in an Interview:** Azure Load Balancer operates at layer four for TCP and UDP and uses configured health probes and rules to select backend destinations. It can expose a public or internal frontend. It is not an HTTP reverse proxy that inherently terminates TLS or routes by URL path; those requirements point toward an application-layer service. The trade-off is efficient transport-level distribution versus limited application awareness. I design probes, backend readiness, idle-timeout behavior, and outbound connectivity explicitly instead of assuming a healthy TCP listener means the application can serve business requests.

**Real-World Analogy or Example:** A dispatcher sends vehicles to open loading bays without inspecting the contents or choosing a department from the invoice URL.

**Implementation Details:** Inspect rules and probe configuration on an existing load balancer.

```powershell
az network lb rule list --resource-group rg-study --lb-name lb-study --query "[].{name:name,protocol:protocol,frontendPort:frontendPort,backendPort:backendPort}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Load-balancing rule inspection failed.' }
az network lb probe list --resource-group rg-study --lb-name lb-study --query "[].{name:name,protocol:protocol,port:port,path:requestPath}" --output table
if ($LASTEXITCODE -ne 0) { throw 'Probe inspection failed.' }
```

| Need | Common starting service |
|---|---|
| Regional TCP/UDP distribution | Azure Load Balancer |
| Regional HTTP routing and WAF | Application Gateway |
| Global HTTP entry and acceleration | Azure Front Door |
| API policies, products, developer access | API Management |

These services can complement each other. Check the current supported SKU and do not assume legacy Basic guidance applies to a new design.

**References:** [Virtual networks](https://learn.microsoft.com/azure/virtual-network/virtual-networks-overview), [NSGs](https://learn.microsoft.com/azure/virtual-network/network-security-groups-overview), [Private Endpoint](https://learn.microsoft.com/azure/private-link/private-endpoint-overview), [PaaS VNet integration](https://learn.microsoft.com/azure/virtual-network/vnet-integration-for-azure-services), [Load Balancer](https://learn.microsoft.com/azure/load-balancer/load-balancer-overview).
