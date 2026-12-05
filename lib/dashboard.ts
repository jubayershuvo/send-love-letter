import { Template } from "@/lib/birthday";

/** Every dashboard URL lives here, so a page never builds one by hand. */
export const DASH = "/dashboard";
export const MUSIC_HREF = `${DASH}/music`;

/** /dashboard/template/<template> : the list of one template */
export const templateHref = (t: Template) => `${DASH}/template/${t}`;
/** /dashboard/template/<template>/new */
export const newHref = (t: Template) => `${templateHref(t)}/new`;
/** /dashboard/template/<template>/<id>/edit */
export const editHref = (t: Template, id: string) => `${templateHref(t)}/${id}/edit`;
