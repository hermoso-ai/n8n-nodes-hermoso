import type { INodeProperties } from 'n8n-workflow';

// Launch: hosted pages and sites, domains, domain email, the launch plan and payments. Plus one operation that
// calls any Hermoso tool by name, so everything the API offers is reachable from n8n.

const show = (resource: string, operation: string[]) => ({
	show: { resource: [resource], operation },
});

export const LAUNCH_RESOURCES = ['business', 'domain', 'domainMail', 'page', 'tool'];

const PAGE_NAME_DESCRIPTION =
	'The page name, which is also its address: spring-sale is served at https://spring-sale.hermoso.page';

const pageName = (operation: string[], resource = 'page'): INodeProperties => ({
	displayName: 'Page Name',
	name: 'pageName',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'e.g. spring-sale',
	displayOptions: show(resource, operation),
	description: PAGE_NAME_DESCRIPTION,
});

const hostname = (operation: string[]): INodeProperties => ({
	displayName: 'Hostname',
	name: 'hostname',
	type: 'string',
	required: true,
	default: '',
	placeholder: 'e.g. www.yourbrand.com',
	displayOptions: show('domain', operation),
	description:
		'The address to serve the page on: a subdomain such as go.yourbrand.com or www.yourbrand.com. A bare root domain cannot take the record; redirect it to www at your DNS host.',
});

const filesOption: INodeProperties = {
	displayName: 'Files (JSON)',
	name: 'files',
	type: 'json',
	default: '[]',
	description:
		'Every file of the site as a JSON array of objects with a path and either content or a file URL, e.g. [{"path":"css/site.css","content":"body{margin:0}"}]. Binary content needs "encoding":"base64".',
};

const registrantField = (
	name: string,
	displayName: string,
	placeholder: string,
	description?: string,
): INodeProperties => ({
	displayName,
	name,
	type: 'string',
	required: true,
	default: '',
	placeholder,
	displayOptions: show('domain', ['buy']),
	...(description ? { description } : {}),
});

export const launchProperties: INodeProperties[] = [
	// ----------------------------------------------------------------- operations
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['page'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				description:
					'Retrieve a hosted page: its live and preview links, every version, its files and its leads',
				action: 'Get a page',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: "Retrieve the brand's hosted pages with their status, link and leads",
				action: 'Get many pages',
			},
			{
				name: 'Publish',
				value: 'publish',
				description:
					'Put a page or a small static site live at https://your-page-name.hermoso.page from HTML or files you provide',
				action: 'Publish a page',
			},
			{
				name: 'Roll Back',
				value: 'rollback',
				description: 'Put a page back on its previous live version, or on a version you name',
				action: 'Roll back a page',
			},
			{
				name: 'Unpublish',
				value: 'unpublish',
				description: 'Take a hosted page offline. Its versions are kept.',
				action: 'Unpublish a page',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Change a published page. Each change is a new version.',
				action: 'Update a page',
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['domain'] } },
		options: [
			{
				name: 'Buy',
				value: 'buy',
				description:
					'Buy a domain. Without Confirm nothing is bought and you get the exact fees; with Confirm you get a payment link to open and pay.',
				action: 'Buy a domain',
			},
			{
				name: 'Check Availability',
				value: 'find',
				description:
					'Check whether domains can be bought and what they cost, first year and renewal. Reserves nothing.',
				action: 'Check domain availability',
			},
			{
				name: 'Connect',
				value: 'connect',
				description:
					'Serve a hosted page on a domain you already own, and get the one DNS record to add',
				action: 'Connect a domain',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description:
					'Retrieve the domains bought through Hermoso: status, expiry, renewal price and auto-renew',
				action: 'Get many domains',
			},
			{
				name: 'Get Status',
				value: 'status',
				description:
					'Check whether a connected domain serves its page yet, and what is still needed',
				action: 'Get domain status',
			},
		],
		default: 'find',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['domainMail'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve the email conversations in the domain inbox, newest first',
				action: 'Get many domain mail conversations',
			},
			{
				name: 'Send',
				value: 'send',
				description:
					'Start a one-to-one email conversation from an address on your domain. Replies come back to the inbox.',
				action: 'Send domain mail',
			},
			{
				name: 'Set Forwarding',
				value: 'setForwarding',
				description:
					'Forward mail for an address on a domain bought through Hermoso to another inbox, or stop forwarding it',
				action: 'Set email forwarding',
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['business'] } },
		options: [
			{
				name: 'Get Launch Status',
				value: 'status',
				description: 'Read the launch plan back: each step, what is done, and what comes next',
				action: 'Get launch status',
			},
			{
				name: 'Get Many Payments',
				value: 'getPayments',
				description: "Retrieve payments taken on the brand's hosted sites",
				action: 'Get many payments',
			},
			{
				name: 'Get Payments Status',
				value: 'paymentsStatus',
				description:
					'Check whether payments are ready for this brand, what is still needed, and the fee and payout terms',
				action: 'Get payments status',
			},
			{
				name: 'Start',
				value: 'start',
				description:
					'Save a business idea on the brand and get a launch plan: brand, landing page, domain, payments and marketing',
				action: 'Start a business',
			},
		],
		default: 'status',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['tool'] } },
		options: [
			{
				name: 'Call',
				value: 'call',
				description:
					'Call any Hermoso tool by name with its own arguments. Every tool the Hermoso API offers is reachable this way.',
				action: 'Call a hermoso tool',
			},
		],
		default: 'call',
	},

	// ----------------------------------------------------------------- page
	pageName(['get', 'publish', 'rollback', 'unpublish', 'update']),
	{
		displayName: 'HTML',
		name: 'html',
		type: 'string',
		typeOptions: { rows: 8 },
		default: '',
		displayOptions: show('page', ['publish', 'update']),
		placeholder: 'e.g. <!doctype html><html>...</html>',
		description:
			'The full HTML of the page, which becomes index.html. Leave empty when you send files instead, or on Update when only settings change.',
	},
	{
		displayName: 'Additional Fields',
		name: 'publishFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show('page', ['publish']),
		options: [
			{
				displayName: 'Cookie Banner',
				name: 'cookieBanner',
				type: 'boolean',
				default: true,
				description:
					'Whether to add a cookie banner and a privacy page. On by default when the page tag forwards visits to ad platforms.',
			},
			filesOption,
			{
				displayName: 'Go Live',
				name: 'live',
				type: 'boolean',
				default: true,
				description: 'Whether this version goes live. Off saves it as a preview only.',
			},
			{
				displayName: 'Note',
				name: 'note',
				type: 'string',
				default: '',
				description: 'What this version changes',
			},
			{
				displayName: 'Show Badge',
				name: 'badge',
				type: 'boolean',
				default: true,
				description:
					'Whether to show the small Made with Hermoso badge. Turning it off needs a paid plan.',
			},
			{
				displayName: 'Title',
				name: 'title',
				type: 'string',
				default: '',
				description: 'A title for the page list. Defaults to the page title in index.html.',
			},
		],
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show('page', ['update']),
		options: [
			{
				displayName: 'Cookie Banner',
				name: 'cookieBanner',
				type: 'boolean',
				default: true,
				description: 'Whether to show the cookie banner and privacy page. No files needed.',
			},
			{ ...filesOption, description: `Files to add or replace. ${filesOption.description}` },
			{
				displayName: 'Go Live',
				name: 'live',
				type: 'boolean',
				default: true,
				description: 'Whether this version goes live. Off saves it as a preview only.',
			},
			{
				displayName: 'Make Version Live',
				name: 'setLive',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 1,
				description: 'Make this existing version live. No files needed.',
			},
			{
				displayName: 'Note',
				name: 'note',
				type: 'string',
				default: '',
				description: 'What this version changes',
			},
			{
				displayName: 'Remove Files',
				name: 'remove',
				type: 'string',
				default: '',
				placeholder: 'e.g. old.html, img/old.png',
				description: 'Paths to delete, separated by commas',
			},
			{
				displayName: 'Replace All Files',
				name: 'replace',
				type: 'boolean',
				default: false,
				description:
					'Whether the new version holds exactly the files sent. Off keeps every file you do not send.',
			},
			{
				displayName: 'Show Badge',
				name: 'badge',
				type: 'boolean',
				default: true,
				description:
					'Whether to show the small Made with Hermoso badge. Turning it off needs a paid plan.',
			},
			{
				displayName: 'Title',
				name: 'title',
				type: 'string',
				default: '',
			},
		],
	},
	{
		displayName: 'Options',
		name: 'getPageOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: show('page', ['get']),
		options: [
			{
				displayName: 'Ad Platform',
				name: 'platform',
				type: 'options',
				options: [
					{ name: 'ChatGPT', value: 'chatgpt' },
					{ name: 'Google', value: 'google' },
					{ name: 'LinkedIn', value: 'linkedin' },
					{ name: 'Meta', value: 'meta' },
					{ name: 'Microsoft', value: 'microsoft' },
					{ name: 'Pinterest', value: 'pinterest' },
					{ name: 'Reddit', value: 'reddit' },
					{ name: 'Snapchat', value: 'snapchat' },
					{ name: 'TikTok', value: 'tiktok' },
					{ name: 'X', value: 'x' },
				],
				default: 'meta',
				description: 'Build a tagged ad destination link for this ad platform',
			},
			{
				displayName: 'File',
				name: 'file',
				type: 'string',
				default: '',
				placeholder: 'e.g. index.html',
				description: "Return this file's source, ready to edit and send back with Update",
			},
			{
				displayName: 'Page Path',
				name: 'path',
				type: 'string',
				default: '',
				placeholder: 'e.g. pricing.html',
				description: 'For the ad destination link: a page of the site other than the home page',
			},
			{
				displayName: 'UTM Campaign',
				name: 'campaign',
				type: 'string',
				default: '',
			},
			{
				displayName: 'UTM Content',
				name: 'content',
				type: 'string',
				default: '',
				placeholder: 'e.g. the ad name',
			},
			{
				displayName: 'Version',
				name: 'version',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 1,
				description: 'With File: the version to read. Defaults to the live one.',
			},
		],
	},
	{
		displayName: 'Version',
		name: 'rollbackVersion',
		type: 'number',
		default: 0,
		displayOptions: show('page', ['rollback']),
		description:
			'The version to go back to. 0 goes back to the version that was live before the current one.',
	},
	{
		displayName: 'Confirm',
		name: 'confirm',
		type: 'boolean',
		default: false,
		displayOptions: show('page', ['unpublish']),
		description:
			'Whether to take the page offline. Off changes nothing and returns what would go offline, so you can check first.',
	},

	// ----------------------------------------------------------------- domain
	{
		displayName: 'Domains or Brand Word',
		name: 'names',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show('domain', ['find']),
		placeholder: 'e.g. yourbrand.com, yourbrand.co or yourbrand',
		description:
			'Full domain names separated by commas, or one brand word to try across common endings and prefixes',
	},
	{
		displayName: 'Domain',
		name: 'domain',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show('domain', ['buy']),
		placeholder: 'e.g. yourbrand.com',
	},
	registrantField('firstName', 'Owner First Name', 'e.g. Alex'),
	registrantField('lastName', 'Owner Last Name', 'e.g. Rivera'),
	registrantField('email', 'Owner Email', 'e.g. name@email.com'),
	registrantField(
		'phone',
		'Owner Phone',
		'e.g. +1.4155550100',
		'In the form +<country code>.<number>',
	),
	registrantField('address1', 'Owner Street Address', 'e.g. 100 Main St'),
	registrantField('city', 'Owner City', 'e.g. Portland'),
	registrantField('state', 'Owner State or Region', 'e.g. OR'),
	registrantField('zip', 'Owner Postal Code', 'e.g. 97201'),
	registrantField('country', 'Owner Country', 'e.g. US', 'Two letters, e.g. US'),
	{
		displayName: 'Additional Fields',
		name: 'buyFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show('domain', ['buy']),
		options: [
			{
				displayName: 'Company Name',
				name: 'companyName',
				type: 'string',
				default: '',
			},
			{
				displayName: 'For Page',
				name: 'page',
				type: 'string',
				default: '',
				description: 'The hosted page or site this domain is for',
			},
		],
	},
	{
		displayName: 'Accept Registration Agreement',
		name: 'acceptRegistrationAgreement',
		type: 'boolean',
		default: false,
		displayOptions: show('domain', ['buy']),
		description:
			'Whether the domain owner has read and accepted the registration agreement. Run once without Confirm to get its link.',
	},
	{
		displayName: 'Confirm',
		name: 'confirm',
		type: 'boolean',
		default: false,
		displayOptions: show('domain', ['buy']),
		description:
			'Whether to go ahead with the purchase. Off returns the exact fees and buys nothing. On returns a payment link for the owner to open and pay by card; nothing is charged by this node.',
	},
	pageName(['connect', 'status'], 'domain'),
	hostname(['connect', 'status']),

	// ----------------------------------------------------------------- domain mail
	{
		displayName: 'Options',
		name: 'mailFilters',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: show('domainMail', ['getAll']),
		options: [
			{
				displayName: 'Address',
				name: 'address',
				type: 'string',
				default: '',
				placeholder: 'e.g. hello@yourbrand.com',
			},
			{
				displayName: 'Domain',
				name: 'domain',
				type: 'string',
				default: '',
				placeholder: 'e.g. yourbrand.com',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 50,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Unanswered Only',
				name: 'unansweredOnly',
				type: 'boolean',
				default: false,
				description: 'Whether to leave out conversations that were already answered',
			},
		],
	},
	{
		displayName: 'From',
		name: 'from',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show('domainMail', ['send']),
		placeholder: 'e.g. hello@yourbrand.com',
		description: 'An address on your domain inbox',
	},
	{
		displayName: 'To',
		name: 'to',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show('domainMail', ['send']),
		placeholder: 'e.g. name@email.com',
		description: 'One or more addresses, separated by commas',
	},
	{
		displayName: 'Subject',
		name: 'subject',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show('domainMail', ['send']),
	},
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		typeOptions: { rows: 5 },
		required: true,
		default: '',
		displayOptions: show('domainMail', ['send']),
		description: 'The plain-text body of the email',
	},
	{
		displayName: 'Additional Fields',
		name: 'mailFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show('domainMail', ['send']),
		options: [
			{
				displayName: 'Attachment URLs',
				name: 'attachments',
				type: 'string',
				default: '',
				placeholder: 'e.g. https://example.com/menu.pdf',
				description:
					'Links to files, separated by commas, up to 10 MB in all. Media > Upload turns a file into a link.',
			},
			{
				displayName: 'BCC',
				name: 'bcc',
				type: 'string',
				default: '',
				description: 'Addresses separated by commas',
			},
			{
				displayName: 'CC',
				name: 'cc',
				type: 'string',
				default: '',
				description: 'Addresses separated by commas',
			},
			{
				displayName: 'From Name',
				name: 'fromName',
				type: 'string',
				default: '',
				placeholder: 'e.g. Juniper Roasters',
			},
			{
				displayName: 'HTML',
				name: 'html',
				type: 'string',
				typeOptions: { rows: 5 },
				default: '',
				description: 'An HTML version of the body',
			},
			{
				displayName: 'Idempotency Key',
				name: 'idempotencyKey',
				type: 'string',
				default: '',
				description:
					'A value unique to this email. If the same value arrives again within 24 hours, Hermoso does not send twice. Leave empty and a key is built from this execution.',
			},
		],
	},
	{
		displayName: 'Domain',
		name: 'forwardDomain',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show('domainMail', ['setForwarding']),
		placeholder: 'e.g. yourbrand.com',
		description: 'A domain bought through Hermoso',
	},
	{
		displayName: 'Alias',
		name: 'alias',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show('domainMail', ['setForwarding']),
		placeholder: 'e.g. hello',
		description: 'The part before the @, or * for every address on the domain',
	},
	{
		displayName: 'Forward To',
		name: 'forwardTo',
		type: 'string',
		default: '',
		displayOptions: show('domainMail', ['setForwarding']),
		placeholder: 'e.g. name@email.com',
		description:
			'The inbox to forward to. Its owner confirms one email first. Not needed when stopping forwarding.',
	},
	{
		displayName: 'Stop Forwarding',
		name: 'remove',
		type: 'boolean',
		default: false,
		displayOptions: show('domainMail', ['setForwarding']),
		description: 'Whether to stop forwarding this address instead of setting it up',
	},
	{
		displayName: 'Confirm',
		name: 'confirm',
		type: 'boolean',
		default: false,
		displayOptions: {
			show: { resource: ['domainMail'], operation: ['setForwarding'], remove: [true] },
		},
		description: 'Whether to really stop forwarding. Off changes nothing.',
	},

	// ----------------------------------------------------------------- business
	{
		displayName: 'Idea',
		name: 'idea',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
		displayOptions: show('business', ['start']),
		placeholder: 'e.g. A coffee subscription called Bean Club',
		description: 'The business idea in your own words. Needed the first time.',
	},
	{
		displayName: 'Additional Fields',
		name: 'businessFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show('business', ['start']),
		options: [
			{
				displayName: 'Budget',
				name: 'budget',
				type: 'string',
				default: '',
				placeholder: 'e.g. $500 a month',
			},
			{
				displayName: 'Business Name',
				name: 'name',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Country',
				name: 'country',
				type: 'string',
				default: '',
				placeholder: 'e.g. US',
				description: 'Two letters',
			},
			{
				displayName: 'Domain',
				name: 'domain',
				type: 'string',
				default: '',
				placeholder: 'e.g. beanclub.com',
				description: 'A domain you want or already own',
			},
		],
	},
	{
		displayName: 'Filters',
		name: 'paymentFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show('business', ['getPayments']),
		options: [
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 50,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Site Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'Only payments taken on this site',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Disputed', value: 'disputed' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Paid', value: 'paid' },
					{ name: 'Partly Refunded', value: 'partly_refunded' },
					{ name: 'Refunded', value: 'refunded' },
				],
				default: 'paid',
			},
		],
	},

	// ----------------------------------------------------------------- tool: call
	{
		displayName: 'Tool Name',
		name: 'toolName',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show('tool', ['call']),
		placeholder: 'e.g. hermoso_credits',
		description:
			"The name of any Hermoso tool. The full list, with each tool's arguments, is at https://app.hermoso.ai/v1/tools.",
	},
	{
		displayName: 'Arguments (JSON)',
		name: 'toolArguments',
		type: 'json',
		default: '{}',
		displayOptions: show('tool', ['call']),
		description: 'The tool\'s own arguments as a JSON object, e.g. {"names": "yourbrand"}',
	},
	{
		displayName: 'Options',
		name: 'toolOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: show('tool', ['call']),
		options: [
			{
				displayName: 'Idempotency Key',
				name: 'idempotencyKey',
				type: 'string',
				default: '',
				description:
					'A value unique to this run. If the same value arrives again within 24 hours, Hermoso returns the first result instead of doing the work twice. Leave empty and a key is built from this execution.',
			},
			{
				displayName: 'Return Job Without Waiting',
				name: 'returnJob',
				type: 'boolean',
				default: false,
				description:
					'Whether a render tool should answer at once with a job to check later (Job > Get) instead of holding the request until it finishes',
			},
		],
	},
];
