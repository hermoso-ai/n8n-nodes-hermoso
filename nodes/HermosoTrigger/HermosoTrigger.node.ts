import type {
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import {
	callTool,
	hermosoApiRequest,
	INBOX_KINDS,
	INBOX_SOURCES,
	listLibrary,
	listPosts,
	shapeConversion,
	shapeInboxItem,
	shapeLead,
	shapePost,
} from '../Hermoso/GenericFunctions';
import { brandProperty, listSearch, loadOptions } from '../Hermoso/methods';

// This node polls. It remembers the IDs it has already seen, so each library file, post, message, lead or conversion
// starts the workflow once. Leads are read from the ad platform at each poll; Hermoso keeps no copy of them.

const SEEN_LIMIT = 1000;

async function readRows(
	this: IPollFunctions,
	event: string,
	brand: string,
): Promise<IDataObject[]> {
	if (event === 'newLibraryItem') {
		const kind = this.getNodeParameter('kind', 'all') as string;
		return await listLibrary.call(this, brand, kind, 60);
	}
	if (event === 'newInboxItem') {
		const sources = (this.getNodeParameter('inboxSources', []) as string[]) ?? [];
		const unanswered = this.getNodeParameter('unansweredOnly', false) as boolean;
		const { data } = await callTool.call(
			this,
			'list_inbox',
			{ sources, limit: 25, unansweredOnly: unanswered || undefined },
			{ brand },
		);
		const keep = INBOX_KINDS[(this.getNodeParameter('inboxType', 'all') as string) || 'all'];
		return ((data.items as IDataObject[]) ?? [])
			.filter((it) => it?.id && it.kind !== 'pushed' && (!keep || keep.includes(String(it.kind))))
			.map(shapeInboxItem);
	}
	if (event === 'newLead') {
		const platform = this.getNodeParameter('leadPlatform', 'meta') as string;
		const form = String(this.getNodeParameter('leadForm', '') ?? '').trim();
		const pageId = String(this.getNodeParameter('leadPage', '') ?? '').trim() || undefined;
		if (platform === 'linkedin') {
			const { data } = await callTool.call(
				this,
				'list_linkedin_leads',
				{ formId: form || undefined, pageId, limit: 50 },
				{ brand },
			);
			return ((data.leads as IDataObject[]) ?? [])
				.filter((l) => l?.id)
				.map((l) => shapeLead('linkedin', l));
		}
		if (!form) throw new NodeOperationError(this.getNode(), 'Pick the Meta instant form to watch');
		const { data } = await callTool.call(
			this,
			'read_meta_leads',
			{ formId: form, pageId, limit: 50 },
			{ brand },
		);
		return ((data.leads as IDataObject[]) ?? [])
			.filter((l) => l?.id)
			.map((l) => shapeLead('meta', l, form));
	}
	if (event === 'newConversion') {
		const response = await hermosoApiRequest.call(this, {
			method: 'GET',
			path: '/events',
			brand,
			qs: {
				limit: 100,
				event_name: this.getNodeParameter('conversionEventName', '') as string,
				source: this.getNodeParameter('conversionSource', '') as string,
			},
		});
		return ((response.body.data as IDataObject[]) ?? [])
			.filter((e) => e?.event_id)
			.map(shapeConversion);
	}
	const channel = String(this.getNodeParameter('channel', '') ?? '') || undefined;
	let statuses: string[] = [];
	let pages = 1;
	if (event === 'postScheduled') {
		statuses = ['scheduled'];
		// The calendar is ordered by publish time, not by when a post was added, so read further.
		pages = 3;
	} else if (event === 'postPublished') {
		statuses = this.getNodeParameter('includePartial', false)
			? ['published', 'partially_published']
			: ['published'];
	} else if (event === 'postFailed') {
		// "indeterminate" means a send was interrupted and Hermoso cannot confirm it went out.
		statuses = this.getNodeParameter('includePartial', true)
			? ['failed', 'indeterminate', 'partially_published']
			: ['failed', 'indeterminate'];
	}
	const rows: IDataObject[] = [];
	for (const status of statuses) {
		const posts = await listPosts.call(this, brand, {
			status,
			channel,
			limit: 100,
			maxPages: pages,
		});
		rows.push(...posts.map(shapePost));
	}
	return rows;
}

export class HermosoTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Hermoso Trigger',
		name: 'hermosoTrigger',
		icon: { light: 'file:../../icons/hermoso.svg', dark: 'file:../../icons/hermoso.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description:
			'Starts the workflow when a Hermoso library file, post, message, lead or conversion arrives',
		defaults: {
			name: 'Hermoso Trigger',
		},
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'hermosoApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Trigger On',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				default: 'newLibraryItem',
				options: [
					{
						name: 'New Conversion',
						value: 'newConversion',
						description:
							'A conversion event is recorded for the brand (website tag, store, form or API)',
					},
					{
						name: 'New Failed Post',
						value: 'postFailed',
						description: 'A post fails to publish, so you can alert the team or retry',
					},
					{
						name: 'New Lead',
						value: 'newLead',
						description: 'Someone fills in a Meta instant form or a LinkedIn lead gen form',
					},
					{
						name: 'New Library Item',
						value: 'newLibraryItem',
						description: 'A finished image or video lands in the Hermoso library',
					},
					{
						name: 'New Message or Comment',
						value: 'newInboxItem',
						description:
							'Someone sends a direct message, comments, mentions the brand or leaves a review',
					},
					{
						name: 'New Published Post',
						value: 'postPublished',
						description: 'A post finishes publishing to its channels',
					},
					{
						name: 'New Scheduled Post',
						value: 'postScheduled',
						description: 'A post is added to the Hermoso publishing calendar',
					},
				],
			},
			brandProperty,
			{
				displayName: 'Kind',
				name: 'kind',
				type: 'options',
				default: 'all',
				displayOptions: { show: { event: ['newLibraryItem'] } },
				options: [
					{ name: 'Images and Videos', value: 'all' },
					{ name: 'Images Only', value: 'image' },
					{ name: 'Videos Only', value: 'video' },
				],
				description: 'Which finished files should start the workflow',
			},
			{
				displayName: 'Channel Name or ID',
				name: 'channel',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getAllChannels', loadOptionsDependsOn: ['brand.value'] },
				default: '',
				displayOptions: { show: { event: ['postScheduled', 'postPublished', 'postFailed'] } },
				description:
					'Only posts that include this channel. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Type',
				name: 'inboxType',
				type: 'options',
				default: 'all',
				displayOptions: { show: { event: ['newInboxItem'] } },
				options: [
					{ name: 'Comments and Replies', value: 'comments' },
					{ name: 'Direct Messages', value: 'messages' },
					{ name: 'Everything', value: 'all' },
					{ name: 'Mentions', value: 'mentions' },
					{ name: 'Reviews', value: 'reviews' },
				],
				description:
					'Which kind of item starts the workflow. A direct message conversation starts it again each time the person sends something new.',
			},
			{
				displayName: 'Channels',
				name: 'inboxSources',
				type: 'multiOptions',
				default: [],
				displayOptions: { show: { event: ['newInboxItem'] } },
				options: INBOX_SOURCES,
				description:
					'Only these channels. Leave empty for every channel connected to the brand. Comments on TikTok, LinkedIn and Threads posts are read one post at a time, so they arrive only through mentions and messages.',
			},
			{
				displayName: 'Only Unanswered',
				name: 'unansweredOnly',
				type: 'boolean',
				default: false,
				displayOptions: { show: { event: ['newInboxItem'] } },
				description: 'Whether to skip items the brand has already replied to',
			},
			{
				displayName: 'Platform',
				name: 'leadPlatform',
				type: 'options',
				default: 'meta',
				displayOptions: { show: { event: ['newLead'] } },
				options: [
					{ name: 'LinkedIn Lead Gen Forms', value: 'linkedin' },
					{ name: 'Meta Instant Forms', value: 'meta' },
				],
				description: 'Where the form lives. The account must be connected to the brand in Hermoso.',
			},
			{
				displayName: 'Page ID',
				name: 'leadPage',
				type: 'string',
				default: '',
				displayOptions: { show: { event: ['newLead'] } },
				description:
					'Only needed when the brand has more than one Facebook Page or LinkedIn Page connected: the Page that owns the form',
			},
			{
				displayName: 'Form Name or ID',
				name: 'leadForm',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getLeadForms',
					loadOptionsDependsOn: ['brand.value', 'leadPlatform', 'leadPage'],
				},
				default: '',
				displayOptions: { show: { event: ['newLead'] } },
				description:
					'The form to watch. Required for Meta; for LinkedIn, leave empty to watch every form the Page owns. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Event Name',
				name: 'conversionEventName',
				type: 'string',
				default: '',
				placeholder: 'e.g. Purchase',
				displayOptions: { show: { event: ['newConversion'] } },
				description: 'Only events with this name. Leave empty for every event.',
			},
			{
				displayName: 'Source',
				name: 'conversionSource',
				type: 'string',
				default: '',
				placeholder: 'e.g. shopify',
				displayOptions: { show: { event: ['newConversion'] } },
				description:
					'Only events from this source, such as hermoso_tag (the website tag), shopify, stripe or api. Leave empty for every source.',
			},
			{
				displayName: 'Include Partly Published Posts',
				name: 'includePartial',
				type: 'boolean',
				default: false,
				displayOptions: { show: { event: ['postPublished'] } },
				description:
					'Whether to include posts that reached some channels and failed on others. The failed_channels field names the ones that did not go out.',
			},
			{
				displayName: 'Include Partly Published Posts',
				name: 'includePartial',
				type: 'boolean',
				default: true,
				displayOptions: { show: { event: ['postFailed'] } },
				description:
					'Whether to also start the workflow when a post reached some channels and failed on others',
			},
		],
	};

	methods = { listSearch, loadOptions };

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as string;
		const brand = String(this.getNodeParameter('brand', '', { extractValue: true }) ?? '').trim();
		const rows = (await readRows.call(this, event, brand)).filter((r) => r.id);

		// A manual test run shows the newest match so there is something to map, and remembers nothing.
		if (this.getMode() === 'manual') {
			return rows.length ? [this.helpers.returnJsonArray(rows.slice(0, 1))] : null;
		}

		const state = this.getWorkflowStaticData('node');
		// The remembered IDs belong to one set of filters. Changing the filters starts a fresh baseline.
		// The 0.1.x events keep their exact scope string, so upgrading never resets a running workflow's memory.
		const newFilters: Record<string, string[]> = {
			newInboxItem: ['inboxType', 'inboxSources', 'unansweredOnly'],
			newLead: ['leadPlatform', 'leadForm', 'leadPage'],
			newConversion: ['conversionEventName', 'conversionSource'],
		};
		const scope = newFilters[event]
			? JSON.stringify({
					event,
					brand,
					...Object.fromEntries(
						newFilters[event].map((name) => [name, this.getNodeParameter(name, '') as unknown]),
					),
				})
			: JSON.stringify({
					event,
					brand,
					kind: event === 'newLibraryItem' ? this.getNodeParameter('kind', 'all') : null,
					channel: event === 'newLibraryItem' ? null : this.getNodeParameter('channel', ''),
				});
		const ids = rows.map((r) => String(r.id));

		if (state.scope !== scope || !Array.isArray(state.seen)) {
			// First run after activation: record what already exists, so old items do not flood the workflow.
			state.scope = scope;
			state.seen = ids.slice(0, SEEN_LIMIT);
			return null;
		}

		const seen = new Set(state.seen as string[]);
		const fresh = rows.filter((r) => !seen.has(String(r.id)));
		state.seen = [...ids, ...(state.seen as string[]).filter((id) => !ids.includes(id))].slice(
			0,
			SEEN_LIMIT,
		);
		if (!fresh.length) return null;
		// Oldest first, so the workflow handles them in the order they happened.
		return [this.helpers.returnJsonArray(fresh.reverse())];
	}
}
