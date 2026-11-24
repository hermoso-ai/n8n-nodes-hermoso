# n8n-nodes-hermoso

This is an n8n community node package for [Hermoso](https://hermoso.ai), marketing on autopilot. It lets you create
on-brand image and video ads, schedule social posts across your connected channels, collect finished renders, save
ads to a swipefile, put pages and small sites live with your own domain and domain email, call any Hermoso tool by
name, and start workflows when new files, posts, messages, leads or conversions appear in Hermoso.

[n8n](https://n8n.io/) is a fair-code licensed workflow automation platform.

- [Installation](#installation)
- [Credentials](#credentials)
- [Operations](#operations)
- [Trigger](#trigger)
- [Usage](#usage)
- [Compatibility](#compatibility)
- [Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community
nodes documentation. In the n8n editor, open **Settings > Community Nodes > Install** and enter `n8n-nodes-hermoso`.

## Credentials

The nodes use a Hermoso API key.

1. Sign in at [app.hermoso.ai](https://app.hermoso.ai).
2. Open **MCP & CLI** and create a key. It starts with `hmk_`.
3. In n8n, create a **Hermoso API** credential and paste the key.

n8n checks the key when you save the credential. A key belongs to your Hermoso login, not to one brand: every node has
a **Brand** picker, and leaving it empty uses the brand the key is set to. Brands another account shared with you
appear in the same list.

## Operations

| Resource | Operation | What it does |
|---|---|---|
| Brand | Get Many | Lists the brand workspaces the key can use |
| Contact | Create or Update | Adds a person to the brand contact list, or updates them when the email or phone is already there, with tags, custom fields and the channels they agreed to |
| Image | Generate | Creates an on-brand image ad from a prompt. Turn on **Return Job Without Waiting** to get a job back at once and collect the file later with Job > Get |
| Video | Generate | Starts a video render and returns the job. Turn on **Wait for Video** to keep checking until the file is ready |
| Job | Get, Get Many | Reads render jobs, with the finished file URL once they are done |
| Library Item | Get Many | Finds the newest images and videos in your Hermoso library, filtered by kind or text |
| Message | Send | Replies to a comment, review or direct message on its own channel (map `inbox_id` from the trigger), sends a WhatsApp message (text inside the 24 hour window, or an approved template), or sends a text from the brand's own number |
| Media | Upload | Stores an image or video in Hermoso, from a public URL or a binary file from an earlier node, and returns a hosted link |
| Post | Create | Publishes now, at a set time, or in the next free queue slot, on one or more connected channels. Outside media links are copied into Hermoso first |
| Post | Get, Get Many | Reads posts with their status and the result on each channel |
| Post | Cancel | Cancels a post that has not gone out yet |
| Swipefile | Save Ad | Saves an ad to a swipefile collection, creating the collection if it does not exist |
| Page | Publish | Puts a page or a small static site live at `https://<name>.hermoso.page` from HTML or files you provide. Hermoso hosts it and adds the brand's tag and lead forms |
| Page | Update | Changes a published page: add or replace files, remove files, make an older version live, or turn the badge or cookie banner on or off. Each change is a new version |
| Page | Get, Get Many | Reads hosted pages with their live and preview links, versions, files and leads. Get can also return a file's source and a tagged ad destination link |
| Page | Unpublish | Takes a page offline. With **Confirm** off it changes nothing and returns what would go offline |
| Page | Roll Back | Puts a page back on its previous live version, or on a version you name |
| Domain | Check Availability | Checks whether domains can be bought and what they cost, first year and renewal. Reserves nothing |
| Domain | Buy | Buys a domain. With **Confirm** off it buys nothing and returns the exact fees and the registration agreement; with **Confirm** and **Accept Registration Agreement** on it returns a payment link for the owner to open and pay by card |
| Domain | Connect | Serves a hosted page on a domain you already own and returns the one DNS record to add |
| Domain | Get Status | Says whether a connected domain serves its page yet, and what is still needed |
| Domain | Get Many | Lists the domains bought through Hermoso with status, expiry and renewal price |
| Domain Mail | Get Many | Lists the email conversations in the domain inbox, newest first |
| Domain Mail | Send | Starts a one-to-one email conversation from an address on your domain. Replies come back to the inbox |
| Domain Mail | Set Forwarding | Forwards an address on a domain bought through Hermoso to another inbox, or stops forwarding it |
| Business | Start | Saves a business idea on the brand and returns a launch plan |
| Business | Get Launch Status | Reads the launch plan back: each step, what is done and what comes next |
| Business | Get Payments Status, Get Many Payments | Says whether payments are ready for the brand, and lists payments taken on its hosted sites |
| Tool | Call | Calls any Hermoso tool by name with its own JSON arguments, so every tool the Hermoso API offers is reachable. Turn on **Return Job Without Waiting** for renders |

Notes:

- **Retries are safe.** Every create call sends an `Idempotency-Key` built from the execution, node and item, so a
  retry inside the same execution returns the first result instead of rendering or posting twice. Set
  **Idempotency Key** under Options to control it yourself.
- **Generating images and videos spends Hermoso credits**, exactly as it does in the app. Pages, domain checks,
  domain mail and status reads are free.
- **Buying a domain spends real money**, so Domain > Buy does nothing until you turn on **Confirm**, and even then it
  only returns a payment link: nothing is charged by the node.
- **Tool > Call** takes any tool name from [the tool list](https://app.hermoso.ai/v1/tools). `GET
  https://app.hermoso.ai/v1/tools/<name>` describes one tool's arguments.
- **Errors say what to do.** An unconnected channel, an unknown brand, a key that was revoked or a low credit balance
  each come back with Hermoso's own message and a next step.
- Post and Job outputs have a **Simplify** switch. Turn it off to get the full API object.

## Trigger

**Hermoso Trigger** polls Hermoso on the schedule you set and starts the workflow once per new item:

- **New Library Item**: a finished image or video lands in the library (all, images only or videos only)
- **New Scheduled Post**: a post is added to the publishing calendar
- **New Published Post**: a post finishes publishing (optionally including partly published posts)
- **New Failed Post**: a post fails, or could not be confirmed, so you can alert the team or retry
- **New Message or Comment**: a direct message, comment, reply, mention or review on any connected channel. A
  direct message conversation starts the workflow again each time the person sends something new
- **New Lead**: a Meta instant form or LinkedIn lead gen form submission, with name, email, phone and every answer.
  Leads are read from the platform at each poll; Hermoso keeps no copy
- **New Conversion**: a conversion event recorded for the brand (website tag, store, form or API), with its value
  and the touch that drove it

When you activate the workflow, the trigger records what already exists and only reports items that appear after that.
A manual test run shows the newest match so you have data to map.

## Usage

Two example workflows are in [`examples/`](examples/). Import them with **Workflows > Import from File**.

**Schedule a post and cancel it**

1. Hermoso > Post > Create. Pick a brand and channels, write a caption, choose **At a Set Time** and a publish time.
2. Hermoso > Post > Cancel with **Post** set by ID to `{{ $json.id }}`.

**Generate an image and collect it**

1. Hermoso > Image > Generate with **Return Job Without Waiting** on. The output has the job `id`.
2. A Wait node of about 45 seconds.
3. Hermoso > Job > Get with **Job** set by ID to the job id. When `status` is `done`, `url` is the finished image.

**Post every new video automatically**

1. Hermoso Trigger > New Library Item, Kind: Videos Only.
2. Hermoso > Post > Create with **Media URLs** set to `{{ $json.url }}` and **When to Publish** set to
   **Next Free Queue Slot**.

## Compatibility

Built and tested with n8n 2.39 on Node.js 24. The package has no runtime dependencies.

## Resources

- [Hermoso API guide](https://hermoso.ai/docs/api/)
- [Hermoso OpenAPI description](https://app.hermoso.ai/openapi.json)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

Questions or problems: hello@hermoso.ai
