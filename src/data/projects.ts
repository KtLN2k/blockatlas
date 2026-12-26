export type Project={id:string;title:string;place:string;country:string;builder:string;lat:number;lng:number;likes:number;tag:string;story:string;hue:number};
export const projects:Project[]=[
{id:'kinderdijk',title:'Windmills of Kinderdijk',place:'Kinderdijk',country:'Netherlands',builder:'MayaBuilds',lat:51.883,lng:4.633,likes:1284,tag:'Landmark',story:'Nineteen windmills, canals and a golden wheat field rebuilt block by block.',hue:42},
{id:'prague',title:'Prague Castle Hill',place:'Prague',country:'Czechia',builder:'StoneFox',lat:50.091,lng:14.401,likes:986,tag:'City',story:'Towers, tiled roofs and the old town rising above the river.',hue:265},
{id:'jaffa',title:'Jaffa Old Port',place:'Jaffa, Tel Aviv',country:'Israel',builder:'BenK',lat:32.054,lng:34.751,likes:743,tag:'Harbor',story:'Stone lanes, fishing boats and sunset over the Mediterranean.',hue:18},
{id:'hallstatt',title:'Hallstatt Lakeside',place:'Hallstatt',country:'Austria',builder:'AlpineCube',lat:47.562,lng:13.649,likes:1102,tag:'Village',story:'A tiny lakeside village tucked under steep green mountains.',hue:150},
];
