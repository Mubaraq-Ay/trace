import { ancestors, commitEntries, stagedContent, type RepositoryState } from "./repository";

export const originPrefix = "refs/remotes/origin/";
export const headsPrefix = "refs/heads/";

export function reachableObjects(objects: RepositoryState["objects"], tips: string[]) {
  const result: RepositoryState["objects"] = {};
  const pending = [...tips];
  while (pending.length) {
    const id = pending.pop()!;
    const object = objects[id];
    if (!object || Object.hasOwn(result, id)) continue;
    result[id] = object;
    if (object.type === "tree") {
      for (const [, entry] of object.entries) pending.push(entry.objectId);
    }
    if (object.type === "commit") {
      pending.push(object.tree);
      if (object.parent) pending.push(object.parent);
      if (object.mergeParent) pending.push(object.mergeParent);
    }
  }
  return result;
}

function requireOrigin(state: RepositoryState) {
  if (!state.origin) throw new Error("Add the simulated origin in the Remote repository panel first.");
  return state.origin;
}

export function fetchOrigin(state: RepositoryState) {
  const origin = requireOrigin(state);
  const branches = Object.entries(origin.refs);
  const refs = { ...state.refs };
  for (const [ref, tip] of branches) refs[originPrefix + ref.slice(headsPrefix.length)] = tip;
  const incoming = reachableObjects(origin.objects, branches.map(([, tip]) => tip));
  return { ...state, refs, objects: { ...state.objects, ...incoming } };
}

export function pushOrigin(state: RepositoryState, branch: string) {
  const origin = requireOrigin(state);
  const ref = headsPrefix + branch;
  const source = state.refs[ref];
  if (!source) throw new Error("No local branch with a commit named " + branch + ".");
  const previous = origin.refs[ref];
  if (previous && previous !== source && !ancestors(state, [source]).some((commit) => commit.id === previous)) {
    throw new Error("Push rejected: non-fast-forward. Fetch origin and integrate its branch before pushing.");
  }
  const objects = reachableObjects(state.objects, [source]);
  return {
    ...state,
    refs: { ...state.refs, [originPrefix + branch]: source },
    origin: { refs: { ...origin.refs, [ref]: source }, objects: { ...origin.objects, ...objects } },
  };
}

export function collaboratorWorkspace(state: RepositoryState): RepositoryState {
  const origin = requireOrigin(state);
  const head = headsPrefix + "main";
  if (!origin.refs[head]) throw new Error("Push main before adding a collaborator commit.");
  const peer: RepositoryState = { head, refs: origin.refs, objects: origin.objects, index: {}, workingDirectory: {}, reflogs: {} };
  const index = commitEntries(peer, origin.refs[head]);
  const workingDirectory = Object.fromEntries(Object.entries(index).map(([path, entry]) => [path, stagedContent(peer, entry)!]));
  return { ...peer, index, workingDirectory };
}
