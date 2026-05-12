# Database Plan

## Tables

### workspaces
- id
- name
- created_by
- created_at

### workspace_members
- id
- workspace_id
- user_id
- role
- created_at

Roles:
- owner
- admin
- member

### approval_requests
- id
- workspace_id
- created_by
- title
- description
- amount
- status
- created_at
- updated_at

Statuses:
- draft
- pending
- approved
- rejected
- cancelled

### approval_recipients
- id
- workspace_id
- request_id
- name
- phone
- status
- last_message_at
- created_at

### whatsapp_messages
- id
- workspace_id
- request_id
- recipient_id
- direction
- provider
- provider_message_id
- from_phone
- to_phone
- body
- created_at

Directions:
- outbound
- inbound

### audit_logs
- id
- workspace_id
- request_id
- actor_type
- actor_id
- action
- metadata
- created_at