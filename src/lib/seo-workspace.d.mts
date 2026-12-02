export type CmsPage={id:string;slug:string;title:string;body:string;summary:string;content_type:string;parent_slug:string;topic_cluster:string;published:boolean;noindex:boolean;meta_title:string;meta_description:string;canonical_url:string};
export type Topic={id:string;topic:string;cluster:string;intent:string;target_path:string;status:string;notes:string};
export type ContentLink={source_slug:string;target_slug:string;anchor_text:string};
export function tidy(v:unknown):string;
export function metadataPatch(row:CmsPage):Partial<Pick<CmsPage,'meta_title'|'meta_description'>>;
export function topicalReport(topics:Topic[],pages:CmsPage[]):(Topic&{issues:string[];page_title:string;page_published:boolean})[];
export function linkReport(pages:CmsPage[],links:ContentLink[]):{unlinked:{slug:string;title:string}[];suggestions:(ContentLink&{cluster:string})[]};
export function inspectSchema(page:CmsPage,origin:string):{state:string;issues:string[]};
