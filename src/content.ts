// Content for the one-page site. Edit captions, works and links here.

const CF = 'https://imagedelivery.net/eVY4ern2bRf7fhcrsxmD0w';
const img = (id: string) => `${CF}/${id}/public`;

export type Photo = { src: string; cap: string; wide: boolean };

const CAP = ['thumbs up in the front yard','back seat, peace sign','the gift of membership','late night visit','behind the wheel, sideways','the mural, sideways','skyline through the windshield','mario and luigi','halloween on the floor','mario and luigi, power pose','leis at lunch','rooftop at golden hour','mirror selfie with the film camera','night drive','the princesses','surprise at the window','packing the trunk','light leak, pillow over the face','the photographer, sideways','peace sign, city ahead'];

// Cloudflare image ids, in the same order as CAP.
const IDS = [
  '1b6d1758-c4a7-4dee-6cf5-ec3332ad5c00',
  '22d2b1c9-068a-4e43-3172-4982a258f400',
  '3e23a46d-e7d5-4941-38c2-2df042b4bf00',
  '3f4ea8c1-2be1-44c5-1414-60b870bf6600',
  '4362a508-10be-495d-45c0-53cfd7782800',
  '480a6c17-afbb-444e-66c0-db6062f4fe00',
  '4af6622f-0668-4c61-d8bb-62a6e160df00',
  '5598d20a-4907-4172-7814-34ab40b46800',
  '59c00fd6-7699-4ed5-26b4-40c898c55600',
  '5b09a7e0-c344-44df-e682-0dc6ee2be200',
  '5df2e6ae-6bb7-4567-8502-9eab3f12fa00',
  '6241b89a-686b-49fc-cff1-4efa36018300',
  '81b1a127-1f88-4380-28c4-5b83eb842900',
  '8ed74b5f-0747-4678-284c-eff90b7c1800',
  'a64a5ff4-fe3e-4ff5-8221-525f378f1600',
  'b02394eb-67b0-4e3a-c2d3-b26c68c6f600',
  'b57a6b9b-10d5-4bae-5628-ee321832e700',
  'd8fee195-c77e-4d15-84e4-a83c48f79b00',
  'dde97dbc-f4b9-4239-80e4-f618a9b21a00',
  'ea2c2b56-6419-4192-81ae-c15826599c00',
];

const WIDE = new Set(['4362a508-10be-495d-45c0-53cfd7782800', '480a6c17-afbb-444e-66c0-db6062f4fe00', '5b09a7e0-c344-44df-e682-0dc6ee2be200', 'a64a5ff4-fe3e-4ff5-8221-525f378f1600', 'dde97dbc-f4b9-4239-80e4-f618a9b21a00']);

export const PHOTOS: Photo[] = IDS.map((id, i) => ({ src: img(id), cap: CAP[i], wide: WIDE.has(id) }));

export const PORTRAIT = img('0263a07e-5cad-4cbf-1902-d7453777be00');

// [title, role, year, description, tools, links]
export type Work = [string, string, string, string, string[], [string, string][]];
export type Group = { l: string; w: Work[] };

export const GROUPS: Group[] = [
 {l:'client work',w:[
  ['project smashburger','site, online ordering + truck booking','2026','charleston smashburger food truck. built the original site with online ordering, now moving it off squarespace to a self-hosted build with a "book the truck" flow and custom form backend.',['design','html/css/js','vercel functions'],[['visit site','https://projectsmashburger.com/']]],
  ['living water trading co','brand storefront','2026','apparel brand with a playful, y2k-leaning storefront: product drops with a shopping bag, an embedded lwtc.radio player and a photo gallery.',['design','development','e-commerce'],[['visit site','https://www.lwtctrading.co/']]],
  ['madilyn gibson','portfolio site','2024','a clean, minimal portfolio for photography and creative work.',['react','typescript','tailwind css'],[['visit site','https://madilyngibson.com/']]],
  ['tim gabrielson','site','2023','comedian, magician and keynote speaker.',['design','development'],[]]]},
 {l:'product · ezhomesearch',w:[
  ['ezhomesearch redesign','website redesign','2026','a ground-up redesign of the ezhomesearch home search experience, built on the new shared design system so web and mobile look and feel like one product.',['design','rails 7','react','design system'],[]],
  ['ez design system','shared components for web + mobile','2026','design tokens and foundational components (buttons, surfaces, forms) shared by the ezhomesearch website and app, with storybook previews and visual diffs on every pr.',['react','storybook','chromatic','design tokens'],[]],
  ['meta listings catalog','integration','2026','pipes real estate listings into meta ad catalogs so they can run as home-listing ads.',['rails 7','postgresql','graph api'],[]]]},
 {l:'personal builds',w:[
  ['claude switch','macos menu bar app','2026','switch between claude accounts, like work and personal, in one click. each profile opens its own claude desktop window or claude code session with separate sign-in, settings and history. free and open source.',['swift','swiftui','macos'],[['github','https://github.com/schristiang2/claude-switch']]],
  ['unslop','brand + pre-launch site','2026','my design repair shop for ai-made sites. not anti-ai: ai just needs someone with taste. pre-launch site with an opening countdown and a waitlist for free recorded roasts.',['brand','design','development'],[['visit site','https://unslopyour.site/']]],
  ['odysseus','self-hosted ai workspace','2026','a private ai workspace running local models on my own machine. no cloud, no data leaving the desk.',['ollama','local llms'],[]],
  ['fitness aggregator','cli tool','2026','pulls fitbit and whoop data into one place from the terminal. built in versioned passes.',['python','typer','rich','httpx'],[]],
  ['album ranker','interactive toy','2026','rank a discography head to head, keyboard-first.',['html','css','javascript'],[['try it','https://christiangibson.com/albumrank']]]]},
 {l:'audio + video',w:[
  ['chs (cool house songs)','ep · cg.','2026','a solo house ep by christian gibson. self produced, mixed, and mastered.',['logic pro'],[['apple music','https://music.apple.com/us/artist/cg/1655944451'],['spotify','https://open.spotify.com/artist/4GXK6YcWg7qOgL8x0OrMir'],['listen','https://christiangibson.com/chs']]],
  ['golf monkey podcast','channel + production','2026','golf podcast and shorts on the golfmonkey youtube channel, which i run with a friend. i handle production, the edit and the channel.',['video','audio','youtube'],[['watch an episode','https://youtu.be/j6v1PmJxHh4'],['apple podcasts','https://podcasts.apple.com/us/podcast/the-golf-monkey-podcast/id1708462299'],['spotify','https://open.spotify.com/show/4ltPF6KksyW03NIiXfkyC5']]],
  ['ballzout sports','production + edit','2024','sports talk podcast. i produce and edit the audio and video for the hosts.',['audio','video','editing'],[['youtube','https://www.youtube.com/@ballzoutsports']]],
  ['be honest','ep · cg. & micah jameson','2022','a collaborative ep with micah jameson. i produced the record and co-wrote the songs.',['production','songwriting','logic pro'],[['apple music','https://music.apple.com/us/album/be-honest-ep/1654811790'],['spotify','https://open.spotify.com/album/2IaBGeiRPSBGFGQn8I13b0'],['listen','https://christiangibson.com/behonest']]],
  ['photo + video','ongoing','now','photography, videography and the occasional dj set.',['photo','video','dj'],[['see instagram','https://www.instagram.com/scg_2/']]]]}
];
