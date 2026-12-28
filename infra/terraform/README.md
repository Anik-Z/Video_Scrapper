# Infrastructure as code (Phase 1)

Terraform modules from docs/12-devops-deployment.md, section 3 are not written yet:
`network`, `database`, `redis`, `storage`, `compute-api`, `compute-worker`, `edge`, `monitoring`.

Until they exist, staging and production are provisioned by hand. Record every manual step in
the runbook so it can be converted to Terraform. Do not create production resources without a
matching module plan.
