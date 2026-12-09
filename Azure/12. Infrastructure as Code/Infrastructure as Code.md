Notes are prepared by Harshal Dhake

<pre>
<a href="#infrastructure-as-code">12. Infrastructure as Code</a>
│   ├── <a href="#arm-templates">ARM Templates</a>
│   ├── <a href="#bicep">Bicep</a>
│   └── <a href="#terraform">Terraform</a>
│
</pre>

> **Scope:** Independent learning examples, not executed provisioning. The storage samples create a billable resource if deployed. Choose one tool as the owner of a resource; do not apply all three examples to the same account. Names must be globally unique, and region/SKU availability and organizational policies must be checked.
>
> PowerShell commands assume existing tools and an authorized subscription context. This task only edits notes; no CLI, Bicep, Terraform, plan, or deployment commands shown below have been run.

<a id="infrastructure-as-code"></a>
# 12. Infrastructure as Code

**Simplest Definition:** Infrastructure as code describes cloud resources in version-controlled files instead of relying on manual portal changes.

**How to Explain in an Interview:** I use declarative infrastructure to review intended changes, reproduce environments, and reduce configuration drift. ARM templates and Bicep target Azure Resource Manager, while Terraform uses providers and state to reconcile configuration with managed resources. Repeatability is not a promise of harmless execution: a parameter or resource change can replace infrastructure or disrupt data. The trade-off is maintaining deployment tooling, identity, and lifecycle rules. I review previews, protect state and secrets, and define ownership so multiple tools do not fight over the same resource.

**Real-World Analogy or Example:** A versioned building plan lets another team reproduce the design, but changing the plan still requires checking whether a wall is load-bearing.

**Implementation Details:** Illustrative Azure what-if for an existing resource group and a Bicep file. This contacts Azure when actually run and requires deployment-analysis permissions.

```powershell
az deployment group what-if --resource-group rg-study --template-file .\main.bicep --parameters storageName=ststudyunique123
if ($LASTEXITCODE -ne 0) { throw 'Infrastructure preview failed.' }
```

| Tool | Authoring format | State/reconciliation model |
|---|---|---|
| ARM templates | JSON | Azure deployment/resource state |
| Bicep | Azure-focused declarative language | Compiles to ARM templates |
| Terraform | HCL and providers | Explicit Terraform state and provider operations |

Review changes to identities, network exposure, deletion behavior, and data retention, not just syntax.

---

<a id="arm-templates"></a>
## ARM Templates

**Simplest Definition:** An ARM template is a JSON document that describes Azure resources and their deployment parameters.

**How to Explain in an Interview:** Azure Resource Manager evaluates the template's parameters, expressions, and dependencies to create or update declared resources. I separate reusable structure from environment-specific values and use supported API versions. ARM is declarative, but the result still depends on resource-provider behavior and deployment mode. The trade-off is direct platform coverage versus verbose JSON. I do not assume removing a resource from an incremental template deletes it, and I treat secrets, outputs, and destructive lifecycle operations as explicit deployment-design concerns.

**Real-World Analogy or Example:** A detailed purchase specification lists what the contractor must install, with parameters for size and location.

**Implementation Details:** This complete resource-group template creates a StorageV2 account with TLS 1.2 minimum, HTTPS-only access, and anonymous blob access disabled.

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "parameters": {
    "storageName": {
      "type": "string",
      "minLength": 3,
      "maxLength": 24
    }
  },
  "resources": [
    {
      "type": "Microsoft.Storage/storageAccounts",
      "apiVersion": "2023-05-01",
      "name": "[parameters('storageName')]",
      "location": "[resourceGroup().location]",
      "kind": "StorageV2",
      "sku": { "name": "Standard_LRS" },
      "properties": {
        "minimumTlsVersion": "TLS1_2",
        "supportsHttpsTrafficOnly": true,
        "allowBlobPublicAccess": false
      }
    }
  ]
}
```

The account name must also satisfy lowercase alphanumeric rules and global uniqueness. Disabling anonymous blobs does not disable the public service endpoint, shared-key access, or all network access. Production needs additional decisions about identity, firewall rules, redundancy, retention, and recovery.

---

<a id="bicep"></a>
## Bicep

**Simplest Definition:** Bicep is a concise Azure-focused language that compiles into ARM templates.

**How to Explain in an Interview:** Bicep gives me symbolic resource references, type checking, modules, and readable declarations while keeping Azure Resource Manager as the deployment engine. It does not need a separate Terraform-style state file, but resources still have lifecycle and ownership concerns. I use modules for meaningful reuse rather than hiding every resource behind layers of indirection. The trade-off is strong Azure integration versus less cross-cloud portability. Compilation checks the declaration, while what-if and controlled deployment review actual intended changes and policy constraints.

**Real-World Analogy or Example:** Bicep is a clearer drafting language for the same construction authority that ultimately receives the ARM specification.

**Implementation Details:** This is the Bicep equivalent of the independent ARM storage example.

```bicep
targetScope = 'resourceGroup'

@minLength(3)
@maxLength(24)
param storageName string

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageName
  location: resourceGroup().location
  kind: 'StorageV2'
  sku: {
    name: 'Standard_LRS'
  }
  properties: {
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
    allowBlobPublicAccess: false
  }
}

output storageId string = storage.id
```

```powershell
az bicep build --file .\main.bicep
if ($LASTEXITCODE -ne 0) { throw 'Bicep compilation failed.' }
```

Compilation alone does not check subscription permission, regional capacity, or every policy. Mark sensitive parameters appropriately, but do not output secret values: deployment outputs and history are not secret stores.

---

<a id="terraform"></a>
## Terraform

**Simplest Definition:** Terraform uses configuration, providers, and state to plan and manage infrastructure resources.

**How to Explain in an Interview:** Terraform compares configuration with its state and provider observations, then proposes changes before applying them. State maps declared resources to real objects and can contain sensitive values, so I protect the remote backend, locking, access, and recovery process. I pin provider compatibility and commit the dependency lock file. The trade-off is multi-provider flexibility versus maintaining state and provider lifecycle behavior. Importing an existing resource, changing its address, or renaming a resource block needs care because a harmless-looking edit can otherwise trigger replacement.

**Real-World Analogy or Example:** A contractor uses both the blueprint and an inventory ledger to know which installed equipment corresponds to each planned component.

**Implementation Details:** This AzureRM 4.x example references an existing group and declares one account. Supply the intended subscription through the provider's supported authentication configuration, such as `ARM_SUBSCRIPTION_ID`; no credentials belong in this file.

```hcl
terraform {
  required_version = ">= 1.6, < 2.0"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  features {}
}

variable "storage_name" {
  type = string
}

data "azurerm_resource_group" "study" {
  name = "rg-study"
}

resource "azurerm_storage_account" "study" {
  name                            = var.storage_name
  resource_group_name             = data.azurerm_resource_group.study.name
  location                        = data.azurerm_resource_group.study.location
  account_tier                    = "Standard"
  account_replication_type        = "LRS"
  min_tls_version                 = "TLS1_2"
  https_traffic_only_enabled       = true
  allow_nested_items_to_be_public = false
}
```

```powershell
terraform fmt -check
if ($LASTEXITCODE -ne 0) { throw 'Terraform formatting check failed.' }
terraform validate
if ($LASTEXITCODE -ne 0) { throw 'Terraform validation failed.' }
```

Validation requires provider initialization. This fragment deliberately omits a remote backend; configure a protected backend before team use. A `sensitive` attribute redacts some display output but does not remove a value from state. Preview with `terraform plan`, review replacements, and never commit state or saved secret-bearing plans.

**References:** [ARM templates](https://learn.microsoft.com/azure/azure-resource-manager/templates/overview), [Bicep overview](https://learn.microsoft.com/azure/azure-resource-manager/bicep/overview), [what-if](https://learn.microsoft.com/azure/azure-resource-manager/bicep/deploy-what-if), [Terraform on Azure](https://learn.microsoft.com/azure/developer/terraform/overview), [AzureRM provider](https://registry.terraform.io/providers/hashicorp/azurerm/latest/docs).
