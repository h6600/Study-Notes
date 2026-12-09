Notes are prepared by Harshal Dhake

<pre>
<a href="#azure-fundamentals">1. Azure Fundamentals</a>
│   ├── <a href="#service-models">IaaS, PaaS, SaaS</a>
│   ├── <a href="#regions-and-zones">Regions and Availability Zones</a>
│   ├── <a href="#resource-groups">Resource Groups</a>
│   └── <a href="#subscriptions">Subscriptions</a>
│
</pre>

> **Scope:** These are independent study examples, not a deployment script. Azure CLI examples use PowerShell syntax and synthetic resource names. They require an existing sign-in, permission, and the intended subscription context; no commands have been executed.

<a id="azure-fundamentals"></a>
# 1. Azure Fundamentals

**Simplest Definition:** Azure is Microsoft's cloud platform for renting computing, storage, networking, and managed application services.

**How to Explain in an Interview:** I describe Azure as a set of building blocks with explicit ownership and billing boundaries. I choose services around the application's availability, security, latency, and operating requirements rather than simply moving every server unchanged. A subscription provides a management and billing scope, resource groups organize related resources, and regions determine where supported services run. Azure manages more of the stack as I move toward managed services, but I still own my application, access decisions, data, and appropriate configuration.

**Real-World Analogy or Example:** A shop rents premises, security services, and utilities instead of constructing a building, but remains responsible for its products and customers.

**Implementation Details:** Inspect the active management context before reasoning about resources. Tenant identity and subscription selection are related but different concepts.

```powershell
az account show --query "{subscription:name,subscriptionId:id,tenantId:tenantId}" --output table
az group list --query "[].{name:name,location:location}" --output table
```

An empty resource-group list does not prove that the account has no resources: verify the subscription, tenant, permissions, and any filters first.

```mermaid
flowchart TD
    T[Microsoft Entra tenant] --> S[Azure subscription]
    S --> R[Resource group]
    R --> A[Application service]
    R --> D[Data service]
    R --> N[Network resources]
```

---

<a id="service-models"></a>
## IaaS, PaaS, SaaS

**Simplest Definition:** IaaS rents infrastructure, PaaS runs your application on a managed platform, and SaaS provides a finished application.

**How to Explain in an Interview:** The difference is how much of the stack I operate. With IaaS, such as a virtual machine, I manage the guest operating system and application. With PaaS, such as App Service, Azure manages the host platform while I supply code and configuration. With SaaS, such as Microsoft 365, I mainly configure and use the product. More management control usually means more operational responsibility; choosing SaaS or PaaS does not transfer responsibility for access control, data classification, or safe application behavior.

**Real-World Analogy or Example:** Renting an empty kitchen resembles IaaS, renting a staffed kitchen platform resembles PaaS, and ordering a meal resembles SaaS.

**Implementation Details:** These inventory commands inspect different service models; they do not create or patch infrastructure.

```powershell
# IaaS: inspect virtual machines whose guest OS you operate.
az vm list --resource-group rg-study --output table
# PaaS: inspect hosted apps without managing their host OS.
az webapp list --resource-group rg-study --output table
```

| Model | Example | Important customer responsibility |
|---|---|---|
| IaaS | Azure Virtual Machines | Guest OS patching, application, data |
| PaaS | Azure App Service | Application dependencies, configuration, data |
| SaaS | Microsoft 365 | User access, tenant configuration, data governance |

The precise responsibility split depends on the product, not just its marketing category.

---

<a id="regions-and-zones"></a>
## Regions and Availability Zones

**Simplest Definition:** A region is a geographic Azure deployment area. Availability zones are separate datacenter groups within a supported region.

**How to Explain in an Interview:** I choose a region based on user latency, data residency, service availability, and recovery requirements. Zones help tolerate a datacenter-level failure within that region when the selected service and SKU support zonal or zone-redundant deployment. They are not equivalent to a second region. Multi-region recovery needs separate routing, replication, and failover decisions. The trade-off is that more redundancy can increase cost and coordination latency, and neither a region pair nor a zone setting automatically makes every application dependency resilient.

**Real-World Analogy or Example:** Separate warehouses in one city protect against one building failing; a warehouse in another city protects against a city-wide disruption.

**Implementation Details:** List available locations, then separately check the service's regional and zonal support.

```powershell
az account list-locations --query "[].{region:name,displayName:displayName}" --output table
```

This command does not prove that a particular SKU has capacity, supports zones, or is available to the subscription. Set recovery-time and recovery-point objectives before choosing replication and failover.

---

<a id="resource-groups"></a>
## Resource Groups

**Simplest Definition:** A resource group is a management container for Azure resources that you want to organize and govern together.

**How to Explain in an Interview:** I normally group resources that share a lifecycle, ownership, or deployment boundary. The group is useful for applying role assignments, tags, policies, and lifecycle operations, but it is not a network security boundary. Its location stores group metadata; individual supported resources can be in other regions. Resources can also depend on resources in another group. The important trade-off is lifecycle coupling: placing a shared database in a disposable application's group creates a dangerous deletion boundary even when the network design is correct.

**Real-World Analogy or Example:** A project folder groups related contracts, but moving contracts into one folder does not restrict who can access the office.

**Implementation Details:** Inspect membership before making any lifecycle change.

```powershell
az group show --name rg-study --query "{name:name,location:location,tags:tags}"
az resource list --resource-group rg-study --query "[].{name:name,type:type}" --output table
```

Deleting a group attempts to delete its contained resources, subject to locks and platform restrictions. Tags are not automatically copied from the group onto every resource.

---

<a id="subscriptions"></a>
## Subscriptions

**Simplest Definition:** An Azure subscription is a scope for managing resources, usage, billing, quotas, and access.

**How to Explain in an Interview:** A subscription separates operational and financial concerns, such as production versus development or different business units. It is associated with a Microsoft Entra tenant, which provides identities, while management groups can organize multiple subscriptions for governance. Quotas and service limits often apply at subscription and regional scopes, so a valid account does not guarantee deployment capacity. The trade-off is governance complexity: more subscriptions can improve isolation and cost accountability, but cross-subscription access, networking, and policy design need deliberate management.

**Real-World Analogy or Example:** A company uses separate utility accounts for its stores while employees still sign in through one corporate identity directory.

**Implementation Details:** Identify the intended subscription explicitly; names alone are not necessarily unique.

```powershell
az account list --query "[].{name:name,id:id,tenant:tenantId,isDefault:isDefault}" --output table
az account show --query "{name:name,id:id,state:state}" --output table
```

Subscription access does not automatically grant data-plane access to a database, storage account, or Key Vault.

**References:** [Shared responsibility](https://learn.microsoft.com/azure/security/fundamentals/shared-responsibility), [regions and zones](https://learn.microsoft.com/azure/reliability/availability-zones-overview), [resource management](https://learn.microsoft.com/azure/azure-resource-manager/management/overview).
