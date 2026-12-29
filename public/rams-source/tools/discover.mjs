import {readFileSync,realpathSync} from "node:fs";
import {resolve,dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {projectProfile} from "./project-profile.mjs";
import {readPortableSource} from "./source-notices.mjs";

const options={},args=process.argv.slice(2);
for(let i=0;i<args.length;i++) {
  if(args[i]==='--list') options.list=true;
  else if(['--query','--item','--project','--profile'].includes(args[i]) && args[i+1] && !args[i+1].startsWith('--')) options[args[i].slice(2)]=args[++i];
  else throw Error("Unknown or incomplete discovery option: "+args[i]);
}
const root=realpathSync(resolve(dirname(fileURLToPath(import.meta.url)),'..'));
const manifest=JSON.parse(readFileSync(join(root,'rams.json'),'utf8'));
const bytes=readFileSync(join(root,'agent-index.json'));
const hash=x=>createHash('sha256').update(x).digest('hex');
if(hash(bytes)!==manifest.files['agent-index.json']?.sha256) throw Error("Agent index hash differs from the source manifest.");
const index=JSON.parse(bytes);
if(index.format!=="rams-agent-index" || index.schemaVersion!==1 || index.version!==manifest.version || index.manifestItemsHash!==hash(JSON.stringify(manifest.items))) throw Error("Agent index does not match this source manifest.");
if((options.profile && !options.project) || (options.project && !options.profile)) throw Error("Use --project and --profile together; profiles are never inferred.");
const sharedRules=["AGENTS.md","docs/foundations.md","docs/interface-quality.md"];
const profile=options.profile ? projectProfile(root,options.project,options.profile) : {kind:"default",inferred:false,fontProfile:"Geist",rules:sharedRules,stylesheets:["styles.css"],optionalPalette:"palette.css"};
const verify=file=>{if(hash(readPortableSource(root,file))!==manifest.files[file]?.sha256)throw Error("Selected source or guide hash differs: "+file);};
for(const file of [...sharedRules,"docs/profiles.md"])verify(file);
const choicesPath = "component-choices.json";
verify(choicesPath);
const choices = JSON.parse(readFileSync(join(root, choicesPath), "utf8"));
const choicePositions = new Map(choices.map(({ id }, position) => [id, position]));
const entriesById = new Map(index.items.map(item => [item.id, item]));
for (const { options } of choices) {
  for (const id of Object.keys(options)) {
    if (!entriesById.has(id)) throw Error("Component choice refers to an unknown item: " + id);
  }
}

function location(path, anchor) {
  verify(path);
  const fragment = anchor ? "#" + anchor : "";
  return { path, ...(anchor ? { anchor } : {}),
    file: new URL("../" + path, import.meta.url).href + fragment,
    url: "https://lab.pablozarate.com/rams/rams-source/" + path + fragment };
}

function usageContract(id) {
  const path = manifest.items[id].usageContract;
  if (path === undefined) return { status: "pending-validation", reason: "No usage contract is declared for this item." };
  if (!/^usage\/[a-z0-9]+(?:-[a-z0-9]+)*\/usage\.yml$/.test(path) || !Object.hasOwn(manifest.files, path)) {
    throw Error("Missing or invalid usage contract for " + id);
  }
  return { ...location(path), sha256: manifest.files[path].sha256 };
}

const normalize = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const stopWords = new Set("a an the for to with and or de del la las el los un una para con y o".split(" "));
function matchesChoices(query) {
  const phrase = ` ${normalize(query)} `;
  const matches = (queries = []) => queries.some(alias => phrase.includes(` ${normalize(alias)} `));
  return choices.map(choice => ({
    ...choice,
    matchedOptions: Object.entries(choice.options).filter(([, option]) => matches(option.queries)).map(([id]) => id),
  })).filter(({ queries, matchedOptions }) => matches(queries) || matchedOptions.length);
}

function decision({ id, options, matchedOptions }) {
  return {
    id,
    ...(matchedOptions ? { matchedOptions } : {}),
    options: Object.entries(options).map(([itemId, { when, source }]) => ({
      id: itemId,
      guide: entriesById.get(itemId).guide,
      when,
      source: source ? location(source.path, source.anchor) : {
        ...location(choicesPath), pointer: `/${choicePositions.get(id)}/options/${itemId}`,
      },
    })),
  };
}

let result={format:"rams-discovery-result",schemaVersion:1,version:manifest.version,sharedRules,profile};
if(options.item) {
  const entry=entriesById.get(options.item);
  if(!entry) throw Error("Unknown item ID: "+options.item);
  for(const file of new Set([...entry.files,entry.guide]))verify(file);
  result={...result,item:entry,usageContract:usageContract(entry.id),packages:manifest.items[entry.id].packages,requirements:manifest.requirements};
  const decisions = choices.filter(({ options }) => Object.hasOwn(options, entry.id)).map(decision);
  if (decisions.length) result.decisions = decisions;
} else if(options.query || options.list) {
  const words = [...new Set(normalize(options.query ?? "").split(" ").filter(word => word && !stopWords.has(word)))];
  const decisions = matchesChoices(options.query ?? "");
  const choiceIds = new Set(decisions.flatMap(({ options }) => Object.keys(options)));
  const matchedChoices = new Set(decisions.flatMap(({ matchedOptions }) => matchedOptions));
  const priority = id => Number(matchedChoices.has(id)) + Number(choiceIds.has(id));
  const listAll = options.list && !options.query;
  const matches=index.items.map(entry=>{
    const names = normalize([entry.id, entry.title, ...entry.exports.values, ...entry.exports.types,
      ...entry.exports.reexports.map(item => item.name), entry.exports.default ?? ""]
      .join(" ").replace(/([a-z0-9])([A-Z])/g, "$1 $2")).split(" ");
    const tags = normalize((entry.tags ?? []).join(" ")).split(" ");
    const headings = normalize(entry.guideTitle).split(" ");
    const scoreWord = word => {
      if (names.includes(word)) return 5;
      if (tags.includes(word)) return 3;
      if (word.length >= 3 && names.some(name => name.startsWith(word))) return 2;
      return headings.includes(word) ? 1 : 0;
    };
    const rankedTerms = words.map(word => [word, scoreWord(word)]);
    const matchedTerms = rankedTerms.filter(([, score]) => score > 0).map(([word]) => word);
    return {...entry,matchedTerms,score:rankedTerms.reduce((total, [, score]) => total + score, 0)};
  }).filter(entry => listAll || entry.matchedTerms.length || choiceIds.has(entry.id))
    .sort((a,b)=>priority(b.id)-priority(a.id) || b.matchedTerms.length-a.matchedTerms.length || b.score-a.score || a.id.localeCompare(b.id));
  result={...result,queryMode:'ranked-keywords',total:matches.length,items:(options.list?matches:matches.slice(0,10)).map(({id,title,kind,guide,matchedTerms})=>({id,title,kind,guide,matchedTerms,completeMatch:matchedTerms.length===words.length})),truncated:!options.list && matches.length>10};
  if (decisions.length) result.decisions = decisions.map(decision);
} else result={...result,count:index.items.length,usage:["node tools/discover.mjs --query 'date range'","node tools/discover.mjs --item motion-date-range-picker","node tools/install.mjs --target <app> --items <IDs> --dry-run"],entry:"llms.txt",index:"agent-index.json"};
console.log(JSON.stringify(result,null,2));
