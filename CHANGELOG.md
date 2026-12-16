# Changelog

## 0.3.1

- Message > Send: the From Number placeholder is a reserved example number.

## 0.3.0

- Page: Publish, Update, Get, Get Many, Unpublish (Confirm off by default) and Roll Back, for pages and small sites
  hosted at `<name>.hermoso.page`.
- Domain: Check Availability, Buy (needs Confirm and Accept Registration Agreement, and returns a payment link),
  Connect, Get Status and Get Many.
- Domain Mail: Get Many, Send and Set Forwarding.
- Business: Start, Get Launch Status, Get Payments Status and Get Many Payments.
- Tool > Call: call any Hermoso tool by name with JSON arguments, optionally returning a render job right away.
- Nothing existing changed.

## 0.2.0

- Trigger events New Message or Comment, New Lead (Meta instant forms, LinkedIn lead gen forms) and New Conversion.
- Message > Send: reply to an inbox item, send a WhatsApp message or template, or send a text from the brand's own
  number. Every send carries an Idempotency-Key, so a retried execution sends once.
- Contact > Create or Update: add or update a person on the brand contact list.
- Nothing existing changed. The four original trigger events keep their remembered items across the upgrade.

## 0.1.3

- Node codex category corrected to "Marketing & Content" on both nodes (the previous value, "Marketing", is not a
  recognised n8n category and was dropped, so the nodes showed with no category).
- `npm run lint` now also checks every codex category against n8n's list.

## 0.1.2

- Source moved to its own repository, hermoso-ai/n8n-nodes-hermoso, published from GitHub Actions with npm provenance.

## 0.1.1

- Published from GitHub Actions with npm provenance. Source now lives in the hermoso-ai/hermoso repository.

## 0.1.0

First release.

- Hermoso node: Brand (Get Many), Image (Generate, optionally returning a job right away), Video (Generate, returning
  the render job or waiting for the file), Job (Get, Get Many), Library Item (Get Many with filters), Media (Upload
  from a URL or a binary file), Post (Create, Get, Get Many, Cancel), Swipefile (Save Ad).
- Hermoso Trigger (polling): New Library Item, New Scheduled Post, New Published Post, New Failed Post.
- Brand, post, job and collection pickers load from your Hermoso account. Channel and model lists load live.
- Every create call sends an Idempotency-Key, so a retry of the same execution never renders or posts twice.
