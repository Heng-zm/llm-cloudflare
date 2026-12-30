var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// index.js
import { DurableObject } from "cloudflare:workers";
import dashboardHtml from "./dashboard.html";
import docsHtml from "./docs.html";
import docsCss from "./docs.css";
import docsClientJs from "./docs.client.js";
import landingHtml from "./landing.html";
import checkkeyHtml from "./checkkey.html";
import chatHtml from "./chat.html";
import errorHtml from "./error.html";
import familyHtml from "./family.html";

// Self-hosted fonts, split page CSS/JS, PWA assets.
import fontsCss from "./fonts.css";
import interLatinWoff from "./fonts/inter-latin.woff2";
import interLatinExtWoff from "./fonts/inter-latin-ext.woff2";
import jetbrainsMonoLatinWoff from "./fonts/jetbrains-mono-latin.woff2";
import jetbrainsMonoLatinExtWoff from "./fonts/jetbrains-mono-latin-ext.woff2";
import notoSansKhmerKhmerWoff from "./fonts/noto-sans-khmer-khmer.woff2";
import ambientCss from "./assets/ambient.css";
import motionCss from "./assets/motion.css";
import footerCss from "./assets/footer.css";
import cursorCss from "./assets/cursor.css";
import clawdCss from "./assets/clawd.css";
import landingCss from "./assets/landing.css";
import landingJs from "./assets/landing.js";
import checkkeyCss from "./assets/checkkey.css";
import checkkeyJs from "./assets/checkkey.js";
import chatCss from "./assets/chat.css";
import chatJs from "./assets/chat.js";
import dashboardCss from "./assets/dashboard.css";
import dashboardJs from "./assets/dashboard.js";
import cursorJs from "./assets/cursor.js";
import clawdJs from "./assets/clawd.js";
import pwaJs from "./assets/pwa.js";
import swJs from "./sw.js";
import manifestWebmanifest from "./manifest.webmanifest";
import icon192Png from "./icons/icon-192.png";
import icon192MaskablePng from "./icons/icon-192-maskable.png";
import icon512Png from "./icons/icon-512.png";
import icon512MaskablePng from "./icons/icon-512-maskable.png";
import appleTouchIconPng from "./icons/apple-touch-icon.png";

// Social share preview (1200x630 PNG served at /og.png) and coffee QR card.
import ogPng from "./og.png";
import coffeeQrPng from "./coffee-qr.png";
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();
var bufferToFormData = /* @__PURE__ */ __name((arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
}, "bufferToFormData");
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = /* @__PURE__ */ __name((request) => "headers" in request, "isRawRequest");
var parseBody = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
    all,
    dot
  });
  return {};
}, "parseBody");
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData) return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request)) request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData) return convertFormDataToBodyData(formData, options);
  return {};
}
__name(parseFormData, "parseFormData");
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]"))) form[key] = value;
    else handleParsingAllValues(form, key, value);
  });
  if (options.dot) Object.entries(form).forEach(([key, value]) => {
    if (key.includes(".")) {
      handleParsingNestedValues(form, key, value, nestingState);
      delete form[key];
    }
  });
  return form;
}
__name(convertFormDataToBodyData, "convertFormDataToBodyData");
var handleParsingAllValues = /* @__PURE__ */ __name((form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) form[key].push(value);
    else form[key] = [form[key], value];
  } else if (!key.endsWith("[]")) form[key] = value;
  else form[key] = [value];
}, "handleParsingAllValues");
var handleParsingNestedValues = /* @__PURE__ */ __name((form, key, value, state) => {
  if (/(?:^|\.)(?:__proto__|constructor\.prototype)\./.test(key)) return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33) throwNestingLimitExceeded();
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS) throwNestingLimitExceeded();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");
var throwNestingLimitExceeded = /* @__PURE__ */ __name(() => {
  throw new Error("Nesting limit exceeded");
}, "throwNestingLimitExceeded");
var splitPath = /* @__PURE__ */ __name((path) => {
  const paths = path.split("/");
  if (paths[0] === "") paths.shift();
  return paths;
}, "splitPath");
var splitRoutingPath = /* @__PURE__ */ __name((routePath) => {
  const { groups, path } = extractGroupsFromPath(routePath);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, "splitRoutingPath");
var extractGroupsFromPath = /* @__PURE__ */ __name((path) => {
  const groups = [];
  path = path.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (match2, index) => {
    const mark = `@${index}`;
    groups.push([mark, match2]);
    return mark;
  });
  return {
    groups,
    path
  };
}, "extractGroupsFromPath");
var replaceGroupMarks = /* @__PURE__ */ __name((paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
      paths[j] = paths[j].replace(mark, groups[i][1]);
      break;
    }
  }
  return paths;
}, "replaceGroupMarks");
var patternCache = {};
var getPattern = /* @__PURE__ */ __name((label, next) => {
  if (label === "*") return "*";
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2]) patternCache[cacheKey] = next === "" ? [
        cacheKey,
        match2[1],
        new RegExp(`^(?:${match2[2]})(?=/$)`)
      ] : next && next[0] !== ":" && next[0] !== "*" ? [
        cacheKey,
        match2[1],
        new RegExp(`^(?:${match2[2]})(?=/${next})`)
      ] : [
        label,
        match2[1],
        new RegExp(`^(?:${match2[2]})$`)
      ];
      else patternCache[cacheKey] = [
        label,
        match2[1],
        true
      ];
    }
    return patternCache[cacheKey];
  }
  return null;
}, "getPattern");
var tryDecode = /* @__PURE__ */ __name((str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
}, "tryDecode");
var decodeURIWithPreservedPercent = /* @__PURE__ */ __name((value) => decodeURI(value.includes("%25") ? value.replace(/%25/g, "%2525") : value), "decodeURIWithPreservedPercent");
var getPath = /* @__PURE__ */ __name((request) => {
  const url = request.url;
  const start = url.charCodeAt(0) === 47 ? 0 : url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      const decoded = tryDecode(path, decodeURIWithPreservedPercent);
      if (/%(?![0-9A-Fa-f]{2})/.test(path)) {
        const rewritten = new URL("http://localhost");
        rewritten.pathname = decoded.replace(/[\\\t\n\r]/g, encodeURIComponent);
        if (tryDecode(rewritten.pathname, decodeURIWithPreservedPercent) !== decoded) return tryDecode(path.replace(/%(?![0-9A-Fa-f]{2})/g, "%25"), decodeURIWithPreservedPercent);
      }
      return decoded;
    } else if (charCode === 63 || charCode === 35) break;
  }
  return url.slice(start, i);
}, "getPath");
var getPathNoStrict = /* @__PURE__ */ __name((request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, "getPathNoStrict");
var mergePath = /* @__PURE__ */ __name((base, sub, ...rest) => {
  if (rest.length) sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, "mergePath");
var tryDecodeURIComponent = /* @__PURE__ */ __name((str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str, "tryDecodeURIComponent");
var _decodeURI = /* @__PURE__ */ __name((value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
}, "_decodeURI");
var _getQueryParam = /* @__PURE__ */ __name((url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1) url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && !/[%+&=]/.test(key)) {
    const queryIndex = url.indexOf("?", 8);
    let keyIndex2 = queryIndex;
    if (keyIndex2 === -1) return;
    if (!url.startsWith(key, keyIndex2 + 1)) keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex2 > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex2))) break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex2 + key.length + 2;
          const endIndex = url.indexOf("&", valueIndex);
          return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
        }
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded) name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "") continue;
    let value;
    if (valueIndex === -1) value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
      results[name].push(value);
    } else results[name] ??= value;
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam = _getQueryParam;
var getQueryParams = /* @__PURE__ */ __name((url, key) => {
  return _getQueryParam(url, key, true);
}, "getQueryParams");
var decodeURIComponent_ = decodeURIComponent;
var utf8TextRegex = /^(?:text\/|application\/(?:[\w.-]+\+)?json|application\/x-www-form-urlencoded)(?!.*charset=(?!utf-?8\b))/i;
var HonoRequest = class {
  static {
    __name(this, "HonoRequest");
  }
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) decoded[key] = tryDecodeURIComponent(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody(this, options);
  }
  #cachedBody = /* @__PURE__ */ __name((key) => {
    const { bodyCache, raw: raw2 } = this;
    const cached = bodyCache[key];
    if (cached) return cached;
    const contentType = raw2.headers.get("content-type");
    if (key === "text") return bodyCache.text ??= !bodyCache.arrayBuffer && contentType && utf8TextRegex.test(contentType) ? raw2.text() : this.#cachedBody("arrayBuffer").then((buffer) => new TextDecoder().decode(buffer));
    const bytes = bodyCache.arrayBuffer ??= bodyCache.text ? bodyCache.text.then((text) => new TextEncoder().encode(text).buffer) : raw2.arrayBuffer();
    if (key === "arrayBuffer") return bytes;
    return bodyCache[key] ??= bytes.then((buffer) => new Response(buffer, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]());
  }, "#cachedBody");
  json() {
    return this.#cachedBody("text").then((text) => JSON.parse(text));
  }
  text() {
    return this.#cachedBody("text");
  }
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  blob() {
    return this.#cachedBody("blob");
  }
  formData() {
    return this.#cachedBody("formData");
  }
  addValidatedData(target, data) {
    (this.#validatedData ??= {})[target] = data;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  get url() {
    return this.raw.url;
  }
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
};
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = /* @__PURE__ */ __name((value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, "raw");
var resolveCallback = /* @__PURE__ */ __name(async (str, phase, preserveCallbacks, context, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) str = str.toString();
    if (str instanceof Promise) str = await str;
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) return Promise.resolve(str);
  if (buffer) buffer[0] += str;
  else buffer = [str];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context
  }))).then((res) => Promise.all(res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context, buffer))).then(() => buffer[0]));
  if (preserveCallbacks) return raw(await resStr, callbacks);
  else return resStr;
}, "resolveCallback");
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = /* @__PURE__ */ __name((contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, "setDefaultContentType");
var createResponseInstance = /* @__PURE__ */ __name((body, init) => new Response(body, init), "createResponseInstance");
var Context = class {
  static {
    __name(this, "Context");
  }
  #rawRequest;
  #req;
  errorHandler;
  env = {};
  #var;
  finalized = false;
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.errorHandler = options.errorHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no FetchEvent");
  }
  get executionCtx() {
    if (this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no ExecutionContext");
  }
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
  }
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) _res.headers.append("set-cookie", cookie);
        } else _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  get render() {
    return (...args) => {
      this.#renderer ??= (content) => this.html(content);
      return this.#renderer(...args);
    };
  }
  get setLayout() {
    return (layout) => this.#layout = layout;
  }
  get getLayout() {
    return () => this.#layout;
  }
  get setRenderer() {
    return (renderer) => {
      this.#renderer = renderer;
    };
  }
  get header() {
    return (name, value, options) => {
      if (this.finalized && !this.#res.bodyUsed) this.#res = createResponseInstance(this.#res.body, this.#res);
      const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
      if (value === void 0) headers.delete(name);
      else if (options?.append) headers.append(name, value);
      else headers.set(name, value);
    };
  }
  get status() {
    return (status) => {
      this.#status = status;
    };
  }
  get set() {
    return (key, value) => {
      this.#var ??= /* @__PURE__ */ new Map();
      this.#var.set(key, value);
    };
  }
  get get() {
    return (key) => {
      return this.#var ? this.#var.get(key) : void 0;
    };
  }
  get var() {
    if (!this.#var) return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers();
      for (const [key, value] of new Headers(arg.headers)) if (key === "set-cookie") responseHeaders.append(key, value);
      else responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count = 0;
        for (const k in headers) if (++count > 1 || typeof headers[k] !== "string") {
          responseHeaders = new Headers();
          break;
        }
      }
      if (responseHeaders) for (const k in headers) {
        const v = headers[k];
        if (typeof v === "string") responseHeaders.set(k, v);
        else {
          responseHeaders.delete(k);
          for (const v2 of v) responseHeaders.append(k, v2);
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  get newResponse() {
    return (...args) => this.#newResponse(...args);
  }
  get body() {
    return (data, arg, headers) => this.#newResponse(data, arg, headers);
  }
  get text() {
    return (text, arg, headers) => {
      return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
    };
  }
  get json() {
    return (object, arg, headers) => {
      const body = JSON.stringify(object);
      if (body === void 0) throw new TypeError("Value is not JSON serializable");
      return this.#newResponse(body, arg, setDefaultContentType("application/json", headers));
    };
  }
  get html() {
    return (html, arg, headers) => {
      const res = /* @__PURE__ */ __name((html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers)), "res");
      return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
    };
  }
  get redirect() {
    return (location, status) => {
      const locationString = String(location);
      this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
      return this.newResponse(null, status ?? 302);
    };
  }
  get notFound() {
    return () => {
      this.#notFoundHandler ??= () => createResponseInstance();
      return this.#notFoundHandler(this);
    };
  }
};
var toError = /* @__PURE__ */ __name((err) => err instanceof Error ? err : new Error(typeof err === "string" ? err : void 0, { cause: err }), "toError");
var compose = /* @__PURE__ */ __name((middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) throw new Error("next() called multiple times");
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context.req.routeIndex = i;
      } else handler = i === middleware.length && next || void 0;
      if (handler) try {
        res = await handler(context, () => {
          const routeIndex = context.req.routeIndex;
          return dispatch(i + 1).finally(() => context.req.routeIndex = routeIndex);
        });
      } catch (err) {
        if (onError) {
          const error = toError(err);
          context.error = error;
          res = await onError(error, context);
          isError = true;
        } else throw err;
      }
      else if (context.finalized === false && onNotFound) res = await onNotFound(context);
      if (res && (context.finalized === false || isError)) context.res = res;
      return context;
    }
    __name(dispatch, "dispatch");
  };
}, "compose");
var METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "options",
  "patch",
  "query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
  static {
    __name(this, "UnsupportedPathError");
  }
};
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";
var HANDLER_PARTS = /* @__PURE__ */ Symbol.for("hono.handlerParts");
var notFoundHandler = /* @__PURE__ */ __name((c) => {
  return c.text("404 Not Found", 404);
}, "notFoundHandler");
var errorHandler = /* @__PURE__ */ __name((err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, "errorHandler");
var Hono = class Hono2 {
  static {
    __name(this, "Hono");
  }
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string") this.#path = args1;
        else this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler) => {
          this.#addRoute(methodName, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler of handlers) this.#addRoute(methodName, this.#path, handler);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute("ALL", this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono2({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler) handler = r.handler;
      else {
        handler = /* @__PURE__ */ __name(async (c, next) => {
          const writable = c;
          const outer = c.errorHandler;
          writable.errorHandler = app2.errorHandler;
          try {
            return (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res;
          } finally {
            writable.errorHandler = outer;
          }
        }, "handler");
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler, r.basePath);
    });
    return this;
  }
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  onError = /* @__PURE__ */ __name((handler) => {
    this.errorHandler = handler;
    return this;
  }, "onError");
  notFound = /* @__PURE__ */ __name((handler) => {
    this.#notFoundHandler = handler;
    return this;
  }, "notFound");
  #addRoute(method, path, handler, baseRoutePath) {
    const parts = handler[HANDLER_PARTS];
    if (parts) {
      parts.forEach((part) => this.#addRoute(method, path, part, baseRoutePath));
      return;
    }
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler
    };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    const error = toError(err);
    c.error = error;
    return this.errorHandler(error, c);
  }
  #dispatch(request, executionCtx, env, method) {
    if (method === "HEAD") return (async () => new Response(null, await this.#dispatch(request, executionCtx, env, "GET")))();
    const path = this.getPath(request, { env });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env,
      executionCtx,
      notFoundHandler: this.#notFoundHandler,
      errorHandler: this.errorHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized) throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  fetch = /* @__PURE__ */ __name((request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  }, "fetch");
  request = /* @__PURE__ */ __name((input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  }, "request");
};
var createNullObject = /* @__PURE__ */ __name(() => /* @__PURE__ */ Object.create(null), "createNullObject");
var hasProtoParam = /* @__PURE__ */ __name((path) => /\/:__proto__(?!\w)/.test(path), "hasProtoParam");
var checkOptionalParameter = /* @__PURE__ */ __name((path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (basePath.endsWith("*")) throw new UnsupportedPathError(path);
        if (results.length === 0 && basePath === "") results.push("/");
        else results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, "checkOptionalParameter");
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = /* @__PURE__ */ __name(((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch) return staticMatch;
    const match3 = path2.match(matcher[0]);
    if (!match3) return [[], emptyParam];
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  }), "match");
  this.match = match2;
  return match2(method, path);
}
__name(match, "match");
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = "[^]*";
var PREFIXED_WILDCARD_REG_EXP_STR = "[^/]*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/[^]*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1) return 1;
  if (a === "[^]*" || a === "(?:|/[^]*)") return b === "[^]*" ? -1 : 1;
  else if (b === "[^]*" || b === "(?:|/[^]*)") return -1;
  if (a === "[^/]+") return 1;
  else if (b === "[^/]+") return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
__name(compareKey, "compareKey");
var Node = class Node2 {
  static {
    __name(this, "Node");
  }
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index, paramMap, context, keys) {
    let node = this;
    for (let i = 0, len = tokens.length; i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ONLY_WILDCARD_REG_EXP_STR
      ] : tokens[i + 1][0] !== "/" ? null : tokens[i - 1] === "/" ? [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : [
        "",
        "",
        PREFIXED_WILDCARD_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (regexpStr.startsWith("^")) throw PATH_ERROR;
          if (new RegExp(regexpStr).test("")) throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr)) throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr)) throw PATH_ERROR;
        }
        keys.push(regexpStr);
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== "[^]*" && (regexpStr !== "(?:|/[^]*)" || node.#children["[^/]*"])) {
            for (const k in node.#children) if ((regexpStr.length > 1 || k.length > 1) && k !== "[^]*" && (k !== "(?:|/[^]*)" || regexpStr === "[^/]*")) throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node2();
        }
        if (name !== "") {
          nextNode.#varIndex ??= context.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        keys.push(token);
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children) if (k.length > 1 && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          nextNode = node.#children[token] = new Node2();
        }
      }
      node = nextNode;
    }
    if (node.#index !== void 0) throw PATH_ERROR;
    node.#index = index;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1) strList.unshift(`#${this.#index}`);
    if (strList.length === 0) return "";
    if (strList.length === 1) return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
};
var Trie = class {
  static {
    __name(this, "Trie");
  }
  #context = { varIndex: 0 };
  #root = new Node();
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    const keys = [];
    if (isStatic) {
      this.#root.insert(path.split(""), -1, [], this.#context, keys);
      this.paths[path] = [
        -1,
        [],
        keys
      ];
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0; ; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./gs) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) if (tokens[j].indexOf(mark) !== -1) {
        tokens[j] = tokens[j].replace(mark, groups[i][1]);
        break;
      }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, keys);
    this.paths[path] = [
      this.#index++,
      paramAssoc,
      keys
    ];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") return [
      /^$/,
      [],
      []
    ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
};
function endsWithWildcard(keys) {
  const tail = keys[keys.length - 1];
  return tail === "[^]*" || tail === "(?:|/[^]*)";
}
__name(endsWithWildcard, "endsWithWildcard");
function covers(wildcard, target) {
  const last = wildcard.length - 1;
  for (let i = 0; i < last; i++) if (wildcard[i] !== target[i]) return i === last - 1 && wildcard[i] === "[^/]*" && target.length === i;
  return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
__name(covers, "covers");
var RegExpRouter = class {
  static {
    __name(this, "RegExpRouter");
  }
  name = "RegExpRouter";
  #handlers;
  #tries;
  constructor() {
    this.#handlers = { ["ALL"]: [] };
    this.#tries = { ["ALL"]: new Trie() };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler) {
    const handlers = this.#handlers;
    if (!handlers) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    if (hasProtoParam(path)) throw new UnsupportedPathError(path);
    const tries = this.#tries;
    if (!handlers[method]) {
      tries[method] = new Trie();
      handlers[method] = [...handlers["ALL"]];
      for (const p in tries["ALL"].paths) this.#insertPath(method, p);
    }
    if (path === "/*") path = "*";
    const methods = method === "ALL" ? Object.keys(handlers) : [method];
    const paths = checkOptionalParameter(path) || [path];
    for (const path2 of paths) for (const m of methods) {
      if (!tries[m].paths[path2]) this.#insertPath(m, path2);
      handlers[m].push([handler, path2]);
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#handlers)) matchers[method] = this.#buildMatcher(method);
    this.#handlers = this.#tries = void 0;
    return matchers;
  }
  #buildMatcher(method) {
    const handlers = this.#handlers[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    const own = createNullObject();
    const entries = handlers.map(([h, p], i) => {
      (own[p] ??= []).push(i);
      return [h, trie.paths[p][1].reduceRight((map, [key, varIndex]) => {
        map[key] = paramReplacementMap[varIndex];
        return map;
      }, createNullObject())];
    });
    const wildcards = Object.keys(own).filter((p) => endsWithWildcard(trie.paths[p][2]));
    for (const path in trie.paths) {
      const [index, , keys] = trie.paths[path];
      const indexes = [...own[path]];
      for (const p of wildcards) if (p !== path && covers(trie.paths[p][2], keys)) indexes.push(...own[p]);
      const data = indexes.sort((a, b) => a - b).map((i) => entries[i]);
      if (index === -1) {
        const last = Math.max(-1, ...data.flatMap(([, map]) => Object.values(map)));
        staticMap[path] = [data, last === -1 ? emptyParam : path.match(regexp).slice(0, last + 1)];
      } else handlerData[index] = data;
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
};
var SmartRouter = class {
  static {
    __name(this, "SmartRouter");
  }
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.#routes) throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) router.add(...routes[i2]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
};
var emptyParams = createNullObject();
var order = 0;
var Node3 = class Node4 {
  static {
    __name(this, "Node");
  }
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set();
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node4();
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam) possibleKeys.add(pattern[1]);
    }
    const methodMap = createNullObject();
    methodMap[method] = {
      handler,
      possibleKeys: [...possibleKeys],
      score: ++order
    };
    curNode.#methods.push(methodMap);
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
          const key = handlerSet.possibleKeys[i2];
          handlerSet.params[key] = params?.[key] && !i2 ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode && nextNode.#pattern === void 0) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern !== "*" || part !== "") {
                if (isLast && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params);
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true) continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              if (!Object.hasOwn(params, name)) params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            if (!Object.hasOwn(params, name)) params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1]) handlerSets.sort((a, b) => {
      return a.score - b.score;
    });
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
};
var TrieRouter = class {
  static {
    __name(this, "TrieRouter");
  }
  name = "TrieRouter";
  #node = new Node3();
  add(method, path, handler) {
    if (hasProtoParam(path)) throw new UnsupportedPathError(path);
    for (const result of checkOptionalParameter(path) || [path]) this.#node.insert(method, result, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};
var Hono3 = class extends Hono {
  static {
    __name(this, "Hono");
  }
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
  }
};
var app = new Hono3({ strict: false });
var now = /* @__PURE__ */ __name(() => (/* @__PURE__ */ new Date()).toISOString(), "now");
var json = /* @__PURE__ */ __name((c, data, status = 200) => c.json(data, status), "json");
var COMMON_SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "X-Permitted-Cross-Domain-Policies": "none",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains"
};
var PAGE_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";
var FAMILY_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https://assets.21st.dev; media-src https://assets.21st.dev; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";
var API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
var COMMON_SECURITY_HEADER_ENTRIES = Object.entries(COMMON_SECURITY_HEADERS);
function applySecurityHeaders(headers, path, method) {
  for (const [name, value] of COMMON_SECURITY_HEADER_ENTRIES) headers.set(name, value);
  const contentType = headers.get("Content-Type") || "";
  const swPolicy = "default-src 'self'; script-src 'self'; connect-src 'self'";
  const isFamily = path === "/family" || path === "/family/";
  headers.set("Content-Security-Policy", /^text\/html\b/i.test(contentType) ? isFamily ? FAMILY_CSP : PAGE_CSP : path === "/sw.js" ? swPolicy : API_CSP);
  const isV1 = path === "/v1" || path.startsWith("/v1/");
  const isAdmin = path === "/admin" || path.startsWith("/admin/");
  const isUserPage = path === "/checkkey" || path === "/checkkey/" || path === "/chat" || path === "/chat/";
  headers.set("Cross-Origin-Resource-Policy", isV1 ? "cross-origin" : "same-origin");
  if (isAdmin || path === "/status" || isV1 && String(method || "").toUpperCase() !== "OPTIONS") {
    headers.set("Cache-Control", "no-store");
  }
  if (isAdmin || isUserPage || isV1) headers.set("X-Robots-Tag", "noindex, nofollow");
}
__name(applySecurityHeaders, "applySecurityHeaders");
function addVaryHeader(headers, value) {
  const current = headers.get("Vary");
  if (!current) {
    headers.set("Vary", value);
    return;
  }
  if (!current.split(",").some((part) => part.trim().toLowerCase() === value.toLowerCase())) headers.set("Vary", current + ", " + value);
}
__name(addVaryHeader, "addVaryHeader");
var TEXT_ASSET_CACHE_MAX = 32;
var textAssetCache = /* @__PURE__ */ new Map();
function prepareTextAsset(text) {
  let entry = textAssetCache.get(text);
  if (!entry) {
    const bytes = encoder.encode(text);
    const etag = crypto.subtle.digest("SHA-256", bytes).then((buf) => `"${hex(buf).slice(0, 32)}"`);
    entry = { bytes, etag };
    if (textAssetCache.size >= TEXT_ASSET_CACHE_MAX) {
      const oldest = textAssetCache.keys().next().value;
      if (oldest !== void 0) textAssetCache.delete(oldest);
    }
    textAssetCache.set(text, entry);
  }
  return entry;
}
__name(prepareTextAsset, "prepareTextAsset");
function pageEtag(html) {
  return prepareTextAsset(html).etag;
}
__name(pageEtag, "pageEtag");
function etagMatches(ifNoneMatch, etag) {
  if (!ifNoneMatch) return false;
  for (const part of String(ifNoneMatch).split(",")) {
    const candidate = part.trim().replace(/^W\//i, "");
    if (candidate === "*" || candidate === etag) return true;
  }
  return false;
}
__name(etagMatches, "etagMatches");
async function servePreparedText(c, asset, contentType, cacheControl) {
  const etag = await asset.etag;
  const headers = { "Content-Type": contentType, "ETag": etag, "Cache-Control": cacheControl };
  if (etagMatches(c.req.header("If-None-Match"), etag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(asset.bytes, { status: 200, headers });
}
__name(servePreparedText, "servePreparedText");
async function serveHtml(c, html, cacheControl) {
  return servePreparedText(c, prepareTextAsset(html), "text/html; charset=UTF-8", cacheControl);
}
__name(serveHtml, "serveHtml");
var PAGE_CACHE_PUBLIC = "public, max-age=300, stale-while-revalidate=86400";
var PAGE_CACHE_PRIVATE = "private, no-cache";
var PAGE_CACHE_NONE = "no-store";
var DOCS_ASSET_CACHE_IMMUTABLE = "public, max-age=31536000, immutable";
var DOCS_ASSET_CACHE_SHORT = "public, max-age=300, stale-while-revalidate=86400";
var docsAssetVersionPromise = null;
function docsAssetVersion() {
  if (!docsAssetVersionPromise) {
    docsAssetVersionPromise = Promise.all([pageEtag(docsCss), pageEtag(docsClientJs)]).then(([cssEtag, jsEtag]) => `${cssEtag.slice(1, 9)}-${jsEtag.slice(1, 9)}`);
  }
  return docsAssetVersionPromise;
}
__name(docsAssetVersion, "docsAssetVersion");
async function serveTextAsset(c, body, contentType, cacheControl) {
  return servePreparedText(c, prepareTextAsset(body), contentType, cacheControl);
}
__name(serveTextAsset, "serveTextAsset");
function bytesEtag(bytes) {
  return crypto.subtle.digest("SHA-256", bytes).then((buf) => `"${hex(buf).slice(0, 32)}"`);
}
__name(bytesEtag, "bytesEtag");
function binaryAsset(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return { bytes, etag: bytesEtag(bytes) };
}
__name(binaryAsset, "binaryAsset");
var FONT_ASSETS = {
  "inter-latin.woff2": binaryAsset(interLatinWoff),
  "inter-latin-ext.woff2": binaryAsset(interLatinExtWoff),
  "jetbrains-mono-latin.woff2": binaryAsset(jetbrainsMonoLatinWoff),
  "jetbrains-mono-latin-ext.woff2": binaryAsset(jetbrainsMonoLatinExtWoff),
  "noto-sans-khmer-khmer.woff2": binaryAsset(notoSansKhmerKhmerWoff)
};
var ICON_ASSETS = {
  "icon-192.png": binaryAsset(icon192Png),
  "icon-192-maskable.png": binaryAsset(icon192MaskablePng),
  "icon-512.png": binaryAsset(icon512Png),
  "icon-512-maskable.png": binaryAsset(icon512MaskablePng),
  "apple-touch-icon.png": binaryAsset(appleTouchIconPng)
};
var SITE_TEXT_ASSETS = [
  ambientCss,
  motionCss,
  footerCss,
  cursorCss,
  clawdCss,
  fontsCss,
  landingCss,
  landingJs,
  checkkeyCss,
  checkkeyJs,
  chatCss,
  chatJs,
  dashboardCss,
  dashboardJs,
  cursorJs,
  clawdJs,
  pwaJs,
  manifestWebmanifest
];
var SITE_TEXT_ROUTES = {
  "/assets/ambient.css": [ambientCss, "text/css; charset=UTF-8"],
  "/assets/motion.css": [motionCss, "text/css; charset=UTF-8"],
  "/assets/footer.css": [footerCss, "text/css; charset=UTF-8"],
  "/assets/cursor.css": [cursorCss, "text/css; charset=UTF-8"],
  "/assets/clawd.css": [clawdCss, "text/css; charset=UTF-8"],
  "/assets/landing.css": [landingCss, "text/css; charset=UTF-8"],
  "/assets/landing.js": [landingJs, "text/javascript; charset=UTF-8"],
  "/assets/checkkey.css": [checkkeyCss, "text/css; charset=UTF-8"],
  "/assets/checkkey.js": [checkkeyJs, "text/javascript; charset=UTF-8"],
  "/assets/chat.css": [chatCss, "text/css; charset=UTF-8"],
  "/assets/chat.js": [chatJs, "text/javascript; charset=UTF-8"],
  "/assets/dashboard.css": [dashboardCss, "text/css; charset=UTF-8"],
  "/assets/dashboard.js": [dashboardJs, "text/javascript; charset=UTF-8"],
  "/assets/cursor.js": [cursorJs, "text/javascript; charset=UTF-8"],
  "/assets/clawd.js": [clawdJs, "text/javascript; charset=UTF-8"],
  "/assets/pwa.js": [pwaJs, "text/javascript; charset=UTF-8"]
};
var fontsCssAssetPromise = null;
function fontsCssAsset() {
  if (!fontsCssAssetPromise) fontsCssAssetPromise = staticAssetVersion().then((version) => prepareTextAsset(fontsCss.split("__SITE_ASSET_V__").join(version)));
  return fontsCssAssetPromise;
}
__name(fontsCssAsset, "fontsCssAsset");
var manifestAssetPromise = null;
function manifestAsset() {
  if (!manifestAssetPromise) manifestAssetPromise = staticAssetVersion().then((version) => prepareTextAsset(manifestWebmanifest.split("__SITE_ASSET_V__").join(version)));
  return manifestAssetPromise;
}
__name(manifestAsset, "manifestAsset");
var docsPageAssetPromise = null;
var staticAssetVersionPromise = null;
function staticAssetVersion() {
  if (!staticAssetVersionPromise) {
    staticAssetVersionPromise = Promise.all([
      ...SITE_TEXT_ASSETS.map((text) => pageEtag(text)),
      ...Object.values(FONT_ASSETS).map((asset) => asset.etag),
      ...Object.values(ICON_ASSETS).map((asset) => asset.etag)
    ]).then(async (parts) => {
      const digest = await crypto.subtle.digest("SHA-256", encoder.encode(parts.join("|")));
      return hex(digest).slice(0, 16);
    });
  }
  return staticAssetVersionPromise;
}
__name(staticAssetVersion, "staticAssetVersion");
var versionedPagePromises = /* @__PURE__ */ new Map();
function versionedPageAsset(html) {
  let pending = versionedPagePromises.get(html);
  if (!pending) {
    pending = staticAssetVersion().then((version) => prepareTextAsset(html.split("__SITE_ASSET_V__").join(version)));
    versionedPagePromises.set(html, pending);
  }
  return pending;
}
__name(versionedPageAsset, "versionedPageAsset");
async function serveVersionedHtml(c, html, cacheControl) {
  return servePreparedText(c, await versionedPageAsset(html), "text/html; charset=UTF-8", cacheControl);
}
__name(serveVersionedHtml, "serveVersionedHtml");
function docsPageAsset() {
  if (!docsPageAssetPromise) {
    docsPageAssetPromise = Promise.all([docsAssetVersion(), staticAssetVersion()]).then(([version, siteVersion]) => prepareTextAsset(docsHtml.split("__DOCS_ASSET_V__").join(version).split("__SITE_ASSET_V__").join(siteVersion)));
  }
  return docsPageAssetPromise;
}
__name(docsPageAsset, "docsPageAsset");
app.use("*", async (c, next) => {
  await next();
  try {
    applySecurityHeaders(c.res.headers, c.req.path, c.req.method);
  } catch (err) {
    console.error("Failed to apply security headers", err);
  }
});
var hex = /* @__PURE__ */ __name((buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join(""), "hex");
var randomHex = /* @__PURE__ */ __name((n = 32) => {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}, "randomHex");
var KEY_BODY_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
var randomKeyBody = /* @__PURE__ */ __name((n = 24) => {
  const limit = 256 - 256 % KEY_BODY_ALPHABET.length;
  let out = "";
  while (out.length < n) {
    const b = new Uint8Array(Math.max(8, (n - out.length) * 2));
    crypto.getRandomValues(b);
    for (const byte of b) {
      if (byte >= limit) continue;
      out += KEY_BODY_ALPHABET[byte % KEY_BODY_ALPHABET.length];
      if (out.length >= n) break;
    }
  }
  return out;
}, "randomKeyBody");
var encoder = new TextEncoder();
async function sha2562(value) {
  return hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}
__name(sha2562, "sha256");
var DEFAULT_MODEL_FALLBACK = "deepseek/deepseek-v4.1-flash-1214";
var LAST_USED_UPDATE_MS = 6e4;
var MAX_UPSTREAM_ERROR_BYTES = 64 * 1024;
var MAX_UPSTREAM_RESPONSE_BYTES = 10 * 1024 * 1024;
var MAX_SSE_BUFFER_CHARS = 1048576;
var DEFAULT_AUTH_CACHE_TTL_MS = 15e3;
var DEFAULT_SETTINGS_CACHE_TTL_MS = 1e4;
var DEFAULT_STATUS_CACHE_TTL_MS = 3e3;
var MAX_CACHE_TTL_MS = 6e4;
var KEY_CACHE_MAX = 5e3;
var NEGATIVE_KEY_CACHE_TTL_MS = 5e3;
var SCHEMA_RECHECK_MS = 6e4;
var settingsCache = null;
var settingsPending = null;
var settingsVersion = 0;
var keyCache = /* @__PURE__ */ new Map();
var keyCacheById = /* @__PURE__ */ new Map();
var usageCache = /* @__PURE__ */ new Map();
var USAGE_CACHE_TTL_MS = 3e3;
var keyLookups = /* @__PURE__ */ new Map();
var keyCacheVersion = 0;
var statusCache = null;
var statusPending = null;
var statusCacheGeneration = 0;
var cacheBackendScope = "d1";
var schemaSupport = { keyLimits: true, rateWindows: true, logDiagnostics: true, logClient: true, statsTables: true };
var schemaRetryAt = { keyLimits: 0, rateWindows: 0, logDiagnostics: 0, logClient: 0, statsTables: 0 };
var STATS_TABLE_RE = /no such table:\s*(?:daily_stats|client_stats)/i;
var D1_READ_LIMIT_RE = /exceeded D1's free tier daily row (?:read|write) limit|daily row (?:read|write) limit|\[code:\s*750[01]\]/i;
var KEY_LIMIT_COLUMN_RE = /(?:no such column:\s*|has no column named\s+)(?:api_keys\.)?(rate_limit_rpm|monthly_token_budget|tokens_used_month|usage_period)/i;
var KEY_SECRET_COLUMN_RE = /(?:no such column:\s*|has no column named\s+)(?:api_keys\.)?key_secret/i;
var LOG_DIAGNOSTIC_COLUMN_RE = /(?:no such column:\s*|has no column named\s+)(?:request_logs\.)?(error_message|error_code|error_type)/i;
var LOG_CLIENT_COLUMN_RE = /(?:no such column:\s*|has no column named\s+)(?:request_logs\.)?(?:client_name|user_agent)/i;
var LOG_ERROR_CODE_COLUMN_RE = /(?:no such column:\s*|has no column named\s+)(?:request_logs\.)?error_code/i;
var parsedModelsRaw;
var parsedModelsValue = [];
function cacheTtlMs(env, name, fallback) {
  const raw2 = env?.[name];
  if (raw2 === void 0 || raw2 === null || raw2 === "") return fallback;
  const n = Number(raw2);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(Math.trunc(n), MAX_CACHE_TTL_MS);
}
__name(cacheTtlMs, "cacheTtlMs");
function isD1ReadLimitError(err) {
  const message = String(err?.message || err || "");
  if (D1_READ_LIMIT_RE.test(message)) return true;
  return D1_READ_LIMIT_RE.test(String(err?.cause?.message || ""));
}
__name(isD1ReadLimitError, "isD1ReadLimitError");
var DEFAULT_SUPABASE_TIMEOUT_MS = 1e4;
var MAX_SUPABASE_TIMEOUT_MS = 3e4;
var DEFAULT_FAILOVER_RETRY_MS = 6e4;
var MAX_FAILOVER_RETRY_MS = 36e5;
var DEFAULT_STANDBY_SYNC_MS = 9e5;
var DEFAULT_RECOVERY_LOG_LIMIT = 0;
var INTERNAL_SETTING_PREFIX = "__gateway_";
var D1_SUPABASE_SYNC_MARKER = "__gateway_d1_sync_watermark";
var ACTIVE_BACKEND_SETTING = "__gateway_active_backend";
var PENDING_KEY_DELETES_SETTING = "__gateway_pending_key_deletes";
var SWITCH_MIGRATION_RETRY_MS = 6e4;
var supabaseConfigUrlRaw;
var supabaseConfigKeyRaw;
var supabaseConfigValue = null;
var d1Failover = {
  active: false,
  startedAt: null,
  startedAtMs: 0,
  nextRetryAt: 0,
  reason: "",
  message: "",
  lastErrorAt: null,
  lastRecoveredAt: null
};
var d1RecoveryPending = null;
var standbySyncPending = null;
var standbySyncAt = 0;
var standbySyncLastError = null;
var standbyTaskChain = Promise.resolve();
var dbSwitchMigration = { direction: "", pending: null, done: false, retryAt: 0, error: "", at: null };
function supabaseCredentials(env) {
  const rawUrl = env?.SUPABASE_URL;
  const serviceKey = env?.SUPABASE_SERVICE_ROLE_KEY;
  const rawKey = String(serviceKey || "").trim() ? serviceKey : env?.SUPABASE_KEY;
  if (rawUrl === supabaseConfigUrlRaw && rawKey === supabaseConfigKeyRaw) return supabaseConfigValue;
  const url = String(rawUrl || "").trim().replace(/\/+$/, "");
  const key = String(rawKey || "").trim();
  supabaseConfigUrlRaw = rawUrl;
  supabaseConfigKeyRaw = rawKey;
  supabaseConfigValue = url && key ? Object.freeze({ url, key }) : null;
  return supabaseConfigValue;
}
__name(supabaseCredentials, "supabaseCredentials");
function databaseBackendOverride(env) {
  const value = String(env?.DB_BACKEND || "").trim().toLowerCase();
  if (value === "d1" || value === "sqlite") return "d1";
  if (value === "supabase" || value === "postgres") return "supabase";
  return "auto";
}
__name(databaseBackendOverride, "databaseBackendOverride");
function failoverRetryMs(env) {
  const raw2 = env?.DB_FAILOVER_RETRY_MS;
  if (raw2 === void 0 || raw2 === null || raw2 === "") return DEFAULT_FAILOVER_RETRY_MS;
  const n = Number(raw2);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_FAILOVER_RETRY_MS;
  return Math.min(Math.max(Math.trunc(n), 1e3), MAX_FAILOVER_RETRY_MS);
}
__name(failoverRetryMs, "failoverRetryMs");
function standbySyncMs(env) {
  const raw2 = env?.DB_STANDBY_SYNC_MS;
  if (raw2 === void 0 || raw2 === null || raw2 === "") return DEFAULT_STANDBY_SYNC_MS;
  const n = Number(raw2);
  if (!Number.isFinite(n) || n < 0) return DEFAULT_STANDBY_SYNC_MS;
  return Math.min(Math.trunc(n), 864e5);
}
__name(standbySyncMs, "standbySyncMs");
function recoveryLogLimit(env) {
  const raw2 = env?.DB_RECOVERY_LOG_LIMIT;
  if (raw2 === void 0 || raw2 === null || raw2 === "") return DEFAULT_RECOVERY_LOG_LIMIT;
  const n = Number(raw2);
  if (!Number.isFinite(n) || n < 0) return DEFAULT_RECOVERY_LOG_LIMIT;
  return Math.min(Math.trunc(n), 1e6);
}
__name(recoveryLogLimit, "recoveryLogLimit");
function isInternalSettingKey(key) {
  return String(key || "").startsWith(INTERNAL_SETTING_PREFIX);
}
__name(isInternalSettingKey, "isInternalSettingKey");
function nextUtcMidnightMs(nowMs = Date.now()) {
  const d = new Date(nowMs);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) + 5e3;
}
__name(nextUtcMidnightMs, "nextUtcMidnightMs");
function isD1FailoverError(err) {
  if (isD1ReadLimitError(err)) return true;
  const message = `${String(err?.message || err || "")} ${String(err?.cause?.message || "")}`;
  if (/no such (?:table|column)|syntax error|UNIQUE constraint|constraint failed/i.test(message)) return false;
  return /D1_ERROR|Network connection lost|internal error|database is locked|storage operation|D1 DB|could not connect|connection (?:lost|reset)|timed out|timeout|service unavailable|temporarily unavailable|overloaded|malformed|not a database|disk I\/O|disk full|read-only/i.test(message);
}
__name(isD1FailoverError, "isD1FailoverError");
function recordD1Failure(env, err) {
  if (!isD1FailoverError(err)) return false;
  if (databaseBackendOverride(env) !== "auto" || !supabaseCredentials(env)) return false;
  const nowMs = Date.now();
  const readLimit = isD1ReadLimitError(err);
  const message = diagnosticText(err?.message || err, 300) || "D1 request failed";
  if (!d1Failover.active) {
    d1Failover.active = true;
    d1Failover.startedAt = new Date(nowMs).toISOString();
    d1Failover.startedAtMs = nowMs;
    d1Failover.reason = readLimit ? "d1_quota_limit" : "d1_unavailable";
    d1Failover.message = message;
    d1Failover.lastErrorAt = d1Failover.startedAt;
    d1Failover.nextRetryAt = readLimit ? nextUtcMidnightMs(nowMs) : nowMs + failoverRetryMs(env);
    syncCacheScope(env);
    console.warn("Cloudflare D1 unavailable; failing over to Supabase standby", d1Failover.reason, message);
  } else {
    d1Failover.lastErrorAt = new Date(nowMs).toISOString();
    const retryAt = readLimit ? nextUtcMidnightMs(nowMs) : nowMs + failoverRetryMs(env);
    if (retryAt > d1Failover.nextRetryAt) d1Failover.nextRetryAt = retryAt;
  }
  return true;
}
__name(recordD1Failure, "recordD1Failure");
function isD1FailoverActive(env) {
  if (!d1Failover.active) return false;
  if (databaseBackendOverride(env) !== "auto") return false;
  return Boolean(supabaseCredentials(env));
}
__name(isD1FailoverActive, "isD1FailoverActive");
function supabaseConfig(env) {
  const override = databaseBackendOverride(env);
  if (override === "d1") return null;
  const cfg = supabaseCredentials(env);
  if (!cfg) return null;
  if (override === "supabase") return cfg;
  return d1Failover.active ? cfg : null;
}
__name(supabaseConfig, "supabaseConfig");
function databaseStatus(env) {
  const override = databaseBackendOverride(env);
  const credentials = supabaseCredentials(env);
  const active = supabaseConfig(env);
  const failoverActive = override === "auto" && Boolean(credentials) && d1Failover.active;
  const status = {
    backend: active ? "supabase" : "d1",
    primary_backend: override === "supabase" ? "supabase" : "d1",
    configured_backend: credentials ? "supabase" : "d1",
    override,
    supabase_configured: Boolean(credentials),
    failover_enabled: override === "auto" && Boolean(credentials),
    failover_active: failoverActive,
    standby_mirror_enabled: override === "auto" && Boolean(credentials) && !failoverActive
  };
  if (failoverActive) {
    status.failover_reason = d1Failover.reason || "d1_unavailable";
    status.failover_since = d1Failover.startedAt;
    status.failover_retry_at = d1Failover.nextRetryAt ? new Date(d1Failover.nextRetryAt).toISOString() : null;
    if (d1Failover.message) status.failover_message = d1Failover.message;
  }
  if (d1Failover.lastRecoveredAt) status.last_recovery_at = d1Failover.lastRecoveredAt;
  if (d1Failover.lastErrorAt) status.last_failover_error_at = d1Failover.lastErrorAt;
  if (standbySyncAt) status.last_standby_sync_at = new Date(standbySyncAt).toISOString();
  if (standbySyncLastError) status.standby_sync_error = standbySyncLastError;
  if (dbSwitchMigration.at) status.last_switch_migration_at = dbSwitchMigration.at;
  if (dbSwitchMigration.error) status.switch_migration_error = dbSwitchMigration.error;
  if (override === "supabase" && !credentials) {
    status.warning = "DB_BACKEND=supabase is set but SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY are missing; using D1.";
  }
  return status;
}
__name(databaseStatus, "databaseStatus");
function standbyMirrorConfigured(env) {
  return databaseBackendOverride(env) === "auto" && Boolean(supabaseCredentials(env)) && !d1Failover.active;
}
__name(standbyMirrorConfigured, "standbyMirrorConfigured");
function standbyMirrorEnabled(env) {
  return databaseBackendOverride(env) === "auto" && Boolean(supabaseCredentials(env)) && !d1Failover.active;
}
__name(standbyMirrorEnabled, "standbyMirrorEnabled");
function activeCacheScope(env) {
  const cfg = supabaseConfig(env);
  return cfg ? `supabase:${cfg.url}` : "d1";
}
__name(activeCacheScope, "activeCacheScope");
function syncCacheScope(env) {
  const scope = activeCacheScope(env);
  if (scope === cacheBackendScope) return scope;
  cacheBackendScope = scope;
  settingsVersion++;
  settingsCache = null;
  settingsPending = null;
  keyCache.clear();
  keyCacheById.clear();
  keyLookups.clear();
  usageCache.clear();
  keyCacheVersion++;
  statusCacheGeneration++;
  statusCache = null;
  statusPending = null;
  return scope;
}
__name(syncCacheScope, "syncCacheScope");
function supabaseTimeoutMs(env) {
  const raw2 = env?.SUPABASE_TIMEOUT_MS;
  if (raw2 === void 0 || raw2 === null || raw2 === "") return DEFAULT_SUPABASE_TIMEOUT_MS;
  const n = Number(raw2);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_SUPABASE_TIMEOUT_MS;
  return Math.min(Math.max(Math.trunc(n), 1e3), MAX_SUPABASE_TIMEOUT_MS);
}
__name(supabaseTimeoutMs, "supabaseTimeoutMs");
async function supabaseFetch(env, url, init) {
  const timeoutMs = supabaseTimeoutMs(env);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, Object.assign({}, init || {}, { signal: controller.signal }));
  } catch (err) {
    if (err?.name === "AbortError" || controller.signal.aborted) {
      throw new Error(`Supabase request timed out after ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
__name(supabaseFetch, "supabaseFetch");
function supabaseHeaders(cfg, extra) {
  return Object.assign({
    apikey: cfg.key,
    Authorization: "Bearer " + cfg.key,
    "Content-Type": "application/json"
  }, extra || {});
}
__name(supabaseHeaders, "supabaseHeaders");
function supabaseRequestConfig(env, opts) {
  const cfg = opts?.standby ? supabaseCredentials(env) : supabaseConfig(env);
  if (!cfg) throw new Error("Supabase is not configured");
  return cfg;
}
__name(supabaseRequestConfig, "supabaseRequestConfig");
async function supabaseRpc(env, fnName, args, opts) {
  const cfg = supabaseRequestConfig(env, opts);
  const res = await supabaseFetch(env, `${cfg.url}/rest/v1/rpc/${encodeURIComponent(fnName)}`, {
    method: "POST",
    headers: supabaseHeaders(cfg),
    body: JSON.stringify(args || {})
  });
  const text = await res.text().catch(() => "");
  if (!res.ok) throw new Error(`Supabase RPC ${fnName} failed (${res.status}): ${text.slice(0, 300)}`);
  if (!text) return null;
  return JSON.parse(text);
}
async function supabaseSelect(env, table, params, opts) {
  const cfg = supabaseRequestConfig(env, opts);
  const url = new URL(`${cfg.url}/rest/v1/${encodeURIComponent(table)}`);
  for (const [key, value] of Object.entries(params || {})) {
    if (value !== void 0 && value !== null) url.searchParams.set(key, String(value));
  }
  const res = await supabaseFetch(env, url.toString(), { headers: supabaseHeaders(cfg) });
  const text = await res.text().catch(() => "");
  if (!res.ok) throw new Error(`Supabase select ${table} failed (${res.status}): ${text.slice(0, 300)}`);
  if (!text) return [];
  return JSON.parse(text);
}
async function supabaseInsert(env, table, row, opts) {
  const cfg = supabaseRequestConfig(env, opts);
  const res = await supabaseFetch(env, `${cfg.url}/rest/v1/${encodeURIComponent(table)}`, {
    method: "POST",
    headers: supabaseHeaders(cfg, { Prefer: "return=minimal" }),
    body: JSON.stringify(row)
  });
  const text = await res.text().catch(() => "");
  if (!res.ok) throw new Error(`Supabase insert ${table} failed (${res.status}): ${text.slice(0, 300)}`);
}
async function supabaseRequest(env, table, method, params, body, prefer, opts) {
  const cfg = supabaseRequestConfig(env, opts);
  const url = new URL(`${cfg.url}/rest/v1/${encodeURIComponent(table)}`);
  for (const [key, value] of Object.entries(params || {})) {
    if (value !== void 0 && value !== null) url.searchParams.set(key, String(value));
  }
  const headers = supabaseHeaders(cfg);
  if (prefer) headers.Prefer = prefer;
  const res = await supabaseFetch(env, url.toString(), {
    method,
    headers,
    body: body === void 0 ? void 0 : JSON.stringify(body)
  });
  const text = await res.text().catch(() => "");
  if (!res.ok) throw new Error(`Supabase ${method} ${table} failed (${res.status}): ${text.slice(0, 300)}`);
  if (!text) return [];
  try {
    return JSON.parse(text);
  } catch {
    return [];
  }
}
async function supabaseUpdate(env, table, params, patch, opts) {
  return await supabaseRequest(env, table, "PATCH", params, patch, opts?.prefer || "return=representation", { standby: Boolean(opts?.standby) });
}
async function supabaseUpsert(env, table, rows, onConflict, opts) {
  const params = onConflict ? { on_conflict: onConflict } : null;
  return await supabaseRequest(env, table, "POST", params, rows, "resolution=merge-duplicates,return=minimal", { standby: Boolean(opts?.standby) });
}
async function supabaseUpsertIgnore(env, table, rows, onConflict, opts) {
  if (!Array.isArray(rows) || !rows.length) return;
  const params = onConflict ? { on_conflict: onConflict } : null;
  return await supabaseRequest(env, table, "POST", params, rows, "resolution=ignore-duplicates,return=minimal", { standby: Boolean(opts?.standby) });
}
async function supabaseDelete(env, table, params, opts) {
  return await supabaseRequest(env, table, "DELETE", params, void 0, opts?.prefer || "return=minimal", { standby: Boolean(opts?.standby) });
}
async function supabaseSelectPaged(env, table, params, opts) {
  const pageSize = Math.min(Math.max(Math.trunc(Number(opts?.pageSize) || 500), 1), 1e3);
  const maxRows = Math.trunc(Number(opts?.maxRows) || 0);
  const rows = [];
  let offset = 0;
  while (true) {
    const query = Object.assign({}, params || {}, { limit: String(pageSize), offset: String(offset) });
    const page = await supabaseSelect(env, table, query, { standby: true });
    const list = Array.isArray(page) ? page : [];
    if (maxRows > 0 && rows.length + list.length > maxRows) {
      rows.push(...list.slice(0, maxRows - rows.length));
      break;
    }
    rows.push(...list);
    if (list.length < pageSize) break;
    offset += list.length;
  }
  return rows;
}
__name(supabaseSelectPaged, "supabaseSelectPaged");
async function supabaseUpsertChunked(env, table, rows, onConflict, opts, size = 500) {
  for (let i = 0; i < rows.length; i += size) {
    await supabaseUpsert(env, table, rows.slice(i, i + size), onConflict, opts);
  }
}
__name(supabaseUpsertChunked, "supabaseUpsertChunked");
async function d1SelectApiKeyRow(db, id) {
  const base = "id, name, key_hash, key_prefix, created_at, last_used_at, revoked_at";
  const variants = [
    `${base}, rate_limit_rpm, monthly_token_budget, tokens_used_month, usage_period, key_secret`,
    `${base}, rate_limit_rpm, monthly_token_budget, tokens_used_month, usage_period`,
    `${base}, key_secret`,
    base
  ];
  let lastErr = null;
  for (const cols of variants) {
    try {
      return await db.prepare(`SELECT ${cols} FROM api_keys WHERE id=?`).bind(id).first();
    } catch (err) {
      const message = String(err?.message || err);
      if (KEY_LIMIT_COLUMN_RE.test(message) || KEY_SECRET_COLUMN_RE.test(message)) {
        lastErr = err;
        continue;
      }
      throw err;
    }
  }
  if (lastErr) throw lastErr;
  return null;
}
__name(d1SelectApiKeyRow, "d1SelectApiKeyRow");
async function d1SelectApiKeysForSync(db) {
  const base = "id, name, key_hash, key_prefix, created_at, last_used_at, revoked_at";
  const variants = [
    `${base}, rate_limit_rpm, monthly_token_budget, tokens_used_month, usage_period, key_secret`,
    `${base}, rate_limit_rpm, monthly_token_budget, tokens_used_month, usage_period`,
    `${base}, key_secret`,
    base
  ];
  let lastErr = null;
  for (const cols of variants) {
    try {
      const result = await db.prepare(`SELECT ${cols} FROM api_keys ORDER BY created_at DESC`).all();
      return result.results || [];
    } catch (err) {
      const message = String(err?.message || err);
      if (KEY_LIMIT_COLUMN_RE.test(message) || KEY_SECRET_COLUMN_RE.test(message)) {
        lastErr = err;
        continue;
      }
      throw err;
    }
  }
  if (lastErr) throw lastErr;
  return [];
}
__name(d1SelectApiKeysForSync, "d1SelectApiKeysForSync");
function normalizeApiKeyForSupabase(row) {
  const out = Object.assign({}, row);
  if (out.rate_limit_rpm === void 0 || out.rate_limit_rpm === null) out.rate_limit_rpm = 0;
  if (out.monthly_token_budget === void 0 || out.monthly_token_budget === null) out.monthly_token_budget = 0;
  if (out.tokens_used_month === void 0 || out.tokens_used_month === null) out.tokens_used_month = 0;
  return out;
}
__name(normalizeApiKeyForSupabase, "normalizeApiKeyForSupabase");
function enqueueStandbyTask(task) {
  const run = standbyTaskChain.then(task, task);
  standbyTaskChain = run.catch(() => {
  });
  return run;
}
__name(enqueueStandbyTask, "enqueueStandbyTask");
function drainStandbyTasks() {
  return standbyTaskChain.catch(() => {
  });
}
__name(drainStandbyTasks, "drainStandbyTasks");
function runStandbyMirror(label, task) {
  return enqueueStandbyTask(task).then(() => {
    standbySyncLastError = null;
  }, (err) => {
    standbySyncLastError = diagnosticText(err?.message || err, 300) || "Standby mirror failed";
    console.error(label, err);
  });
}
__name(runStandbyMirror, "runStandbyMirror");
async function mirrorKeyRowToSupabase(env, row) {
  if (!standbyMirrorConfigured(env) || !row || row.id == null) return;
  const normalized = normalizeApiKeyForSupabase(row);
  await runStandbyMirror("Standby key mirror failed", async () => {
    await supabaseUpsert(env, "api_keys", [normalized], "id", { standby: true });
  });
}
__name(mirrorKeyRowToSupabase, "mirrorKeyRowToSupabase");
async function mirrorKeyToSupabase(env, keyId, patch) {
  if (!standbyMirrorConfigured(env) || !keyId) return;
  let row = null;
  try {
    row = await d1SelectApiKeyRow(env.DB, keyId);
  } catch (err) {
    recordD1Failure(env, err);
  }
  if (row) {
    await mirrorKeyRowToSupabase(env, patch ? Object.assign({}, row, patch) : row);
    return;
  }
  if (!patch) return;
  await drainStandbyTasks();
  const normalizedPatch = Object.assign({}, patch);
  await runStandbyMirror("Standby key mirror failed", async () => {
    await supabaseUpdate(env, "api_keys", { id: `eq.${keyId}` }, normalizedPatch, { prefer: "return=minimal", standby: true });
  });
}
__name(mirrorKeyToSupabase, "mirrorKeyToSupabase");
async function mirrorKeyLastUsedToSupabase(env, keyId, lastUsedAt) {
  if (!standbyMirrorConfigured(env) || !keyId) return;
  await runStandbyMirror("Standby last-used mirror failed", async () => {
    await supabaseUpdate(
      env,
      "api_keys",
      { id: `eq.${keyId}` },
      { last_used_at: lastUsedAt },
      { prefer: "return=minimal", standby: true }
    );
  });
}
__name(mirrorKeyLastUsedToSupabase, "mirrorKeyLastUsedToSupabase");
async function mirrorSettingsToSupabase(env, rows) {
  if (!standbyMirrorConfigured(env) || !Array.isArray(rows) || !rows.length) return;
  const normalized = rows.map((row) => ({
    key: String(row.key),
    value: String(row.value ?? ""),
    updated_at: row.updated_at || new Date().toISOString()
  }));
  await runStandbyMirror("Standby settings mirror failed", async () => {
    await supabaseUpsertChunked(env, "settings", normalized, "key", { standby: true });
  });
}
__name(mirrorSettingsToSupabase, "mirrorSettingsToSupabase");
function mirrorLogToSupabase(env, args) {
  if (!standbyMirrorConfigured(env)) return Promise.resolve();
  return runStandbyMirror("Standby log mirror failed", async () => {
    await supabaseRpc(env, "gateway_log_request", args, { standby: true });
  });
}
__name(mirrorLogToSupabase, "mirrorLogToSupabase");
function buildGatewayLogRpcArgs(params) {
  return {
    p_id: params.id,
    p_api_key_id: params.keyId,
    p_model: params.model,
    p_method: "POST",
    p_path: params.requestPath,
    p_status: params.status,
    p_duration_ms: params.duration,
    p_prompt_tokens: params.promptTokens,
    p_completion_tokens: params.completionTokens,
    p_total_tokens: params.totalTokens,
    p_ip: params.ip,
    p_created_at: params.createdAt,
    p_error_message: params.errorMessage,
    p_error_code: params.errorCode,
    p_error_type: params.errorType,
    p_client_name: params.clientName,
    p_user_agent: params.userAgent,
    p_period: params.period
  };
}
__name(buildGatewayLogRpcArgs, "buildGatewayLogRpcArgs");
async function getSupabaseSyncMarker(env) {
  const rows = await supabaseSelect(env, "settings", {
    select: "key,value",
    key: `eq.${D1_SUPABASE_SYNC_MARKER}`,
    limit: "1"
  }, { standby: true });
  const row = Array.isArray(rows) ? rows[0] : null;
  return row && row.value ? String(row.value) : null;
}
__name(getSupabaseSyncMarker, "getSupabaseSyncMarker");
async function d1SelectLogsForSync(env, options = {}) {
  const db = env.DB;
  const since = options.since || null;
  const maxRows = Math.max(0, Math.trunc(Number(options.limit) || 0));
  const pageSize = 500;
  const base = "id, api_key_id, model, method, path, status, duration_ms, prompt_tokens, completion_tokens, total_tokens, ip, created_at";
  const variants = [
    `${base}, error_message, error_code, error_type, client_name, user_agent`,
    `${base}, error_message, error_code, error_type`,
    base
  ];
  let lastErr = null;
  for (const columns of variants) {
    const rows = [];
    let offset = 0;
    let succeeded = false;
    try {
      while (true) {
        if (maxRows && rows.length >= maxRows) break;
        const want = maxRows ? Math.min(pageSize, maxRows - rows.length) : pageSize;
        const where = since ? " WHERE created_at >= ?" : "";
        const dir = maxRows ? "DESC" : "ASC";
        const sql = `SELECT ${columns} FROM request_logs${where} ORDER BY created_at ${dir}, id ${dir} LIMIT ? OFFSET ?`;
        const stmt = db.prepare(sql);
        const args = since ? [since, want, offset] : [want, offset];
        const result = await stmt.bind(...args).all();
        const page = result.results || [];
        for (const source of page) {
          const row = Object.assign({}, source);
          if (row.prompt_tokens == null) row.prompt_tokens = 0;
          if (row.completion_tokens == null) row.completion_tokens = 0;
          if (row.total_tokens == null) row.total_tokens = 0;
          rows.push(row);
        }
        if (page.length < want) break;
        offset += page.length;
      }
      succeeded = true;
      if (maxRows) rows.reverse();
      return rows;
    } catch (err) {
      const message = String(err?.message || err);
      if (LOG_DIAGNOSTIC_COLUMN_RE.test(message) || LOG_CLIENT_COLUMN_RE.test(message)) {
        lastErr = err;
        continue;
      }
      if (succeeded) throw err;
      throw err;
    }
  }
  if (lastErr) throw lastErr;
  return [];
}
__name(d1SelectLogsForSync, "d1SelectLogsForSync");
async function syncLogsD1ToSupabase(env, since, options = {}) {
  const limit = Math.max(0, Math.trunc(Number(options.limit) || 0));
  const rows = await d1SelectLogsForSync(env, { since, limit });
  if (rows.length) await supabaseUpsertChunked(env, "request_logs", rows, "id", { standby: true }, 500);
  return rows.length;
}
__name(syncLogsD1ToSupabase, "syncLogsD1ToSupabase");
async function d1SelectRateWindowsForSync(env) {
  const cutoff = Math.floor(Date.now() / 6e4) - 120;
  try {
    const result = await env.DB.prepare("SELECT api_key_id, window_start, requests FROM api_key_rate_windows WHERE window_start >= ?").bind(cutoff).all();
    return (result.results || []).filter((row) => row && row.api_key_id != null && row.window_start != null).map((row) => ({
      api_key_id: String(row.api_key_id),
      window_start: Number(row.window_start),
      requests: Number(row.requests || 0)
    }));
  } catch (err) {
    if (/no such table:\s*api_key_rate_windows/i.test(String(err?.message || err))) return [];
    throw err;
  }
}
__name(d1SelectRateWindowsForSync, "d1SelectRateWindowsForSync");
async function syncRateWindowsD1ToSupabase(env) {
  const rows = await d1SelectRateWindowsForSync(env);
  if (rows.length) await supabaseUpsertChunked(env, "api_key_rate_windows", rows, "api_key_id,window_start", { standby: true }, 500);
  return rows.length;
}
__name(syncRateWindowsD1ToSupabase, "syncRateWindowsD1ToSupabase");
function pendingDeleteIdsFromValue(value) {
  try {
    const parsed = JSON.parse(String(value || "[]"));
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.map((x) => String(x || "")).filter(Boolean)));
  } catch {
    return [];
  }
}
__name(pendingDeleteIdsFromValue, "pendingDeleteIdsFromValue");
async function readPendingKeyDeletes(env) {
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key=?").bind(PENDING_KEY_DELETES_SETTING).first();
    return pendingDeleteIdsFromValue(row?.value);
  } catch (err) {
    if (/no such table:\s*settings/i.test(String(err?.message || err))) return [];
    throw err;
  }
}
__name(readPendingKeyDeletes, "readPendingKeyDeletes");
async function writePendingKeyDeletes(env, ids) {
  const clean = Array.from(new Set((ids || []).map((x) => String(x || "")).filter(Boolean)));
  try {
    if (!clean.length) {
      await env.DB.prepare("DELETE FROM settings WHERE key=?").bind(PENDING_KEY_DELETES_SETTING).run();
      return;
    }
    const stamp = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO settings(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at"
    ).bind(PENDING_KEY_DELETES_SETTING, JSON.stringify(clean), stamp).run();
  } catch (err) {
    if (!/no such table:\s*settings/i.test(String(err?.message || err))) throw err;
  }
}
__name(writePendingKeyDeletes, "writePendingKeyDeletes");
async function addPendingKeyDelete(env, id) {
  if (!id) return;
  const ids = await readPendingKeyDeletes(env);
  if (!ids.includes(String(id))) {
    ids.push(String(id));
    await writePendingKeyDeletes(env, ids);
  }
}
__name(addPendingKeyDelete, "addPendingKeyDelete");
async function removePendingKeyDelete(env, id) {
  const ids = await readPendingKeyDeletes(env);
  const next = ids.filter((x) => x !== String(id));
  if (next.length !== ids.length) await writePendingKeyDeletes(env, next);
}
__name(removePendingKeyDelete, "removePendingKeyDelete");
async function deleteKeyFromSupabaseStandby(env, id) {
  await supabaseDelete(env, "api_keys", { id: `eq.${id}` }, { standby: true });
  for (const table of ["api_key_rate_windows", "client_stats"]) {
    try {
      await supabaseDelete(env, table, { api_key_id: `eq.${id}` }, { standby: true });
    } catch (err) {
      console.warn(`Standby cleanup of ${table} after key delete failed`, err?.message || err);
    }
  }
}
__name(deleteKeyFromSupabaseStandby, "deleteKeyFromSupabaseStandby");
async function flushPendingKeyDeletesToSupabase(env) {
  const ids = await readPendingKeyDeletes(env);
  if (!ids.length) return 0;
  const remaining = [];
  let firstErr = null;
  for (const id of ids) {
    try {
      await deleteKeyFromSupabaseStandby(env, id);
    } catch (err) {
      remaining.push(id);
      if (!firstErr) firstErr = err;
    }
  }
  if (remaining.length !== ids.length) {
    try {
      await writePendingKeyDeletes(env, remaining);
    } catch (err) {
      console.error("Failed updating pending key delete marker", err);
      if (!firstErr) firstErr = err;
    }
  }
  if (firstErr) throw firstErr;
  return ids.length;
}
__name(flushPendingKeyDeletesToSupabase, "flushPendingKeyDeletesToSupabase");
async function deleteD1KeysMissingFromSource(env, sourceIds) {
  let rows = [];
  try {
    const result = await env.DB.prepare("SELECT id FROM api_keys").all();
    rows = result.results || [];
  } catch (err) {
    if (/no such table:\s*api_keys/i.test(String(err?.message || err))) return 0;
    throw err;
  }
  const stale = rows.map((row) => String(row.id)).filter((id) => !sourceIds.has(id));
  if (!stale.length) return 0;
  await d1BatchChunks(env.DB, stale.map((id) => env.DB.prepare("DELETE FROM api_keys WHERE id=?").bind(id)), 100);
  for (const table of ["api_key_rate_windows", "client_stats"]) {
    try {
      await d1BatchChunks(env.DB, stale.map((id) => env.DB.prepare(`DELETE FROM ${table} WHERE api_key_id=?`).bind(id)), 100);
    } catch (err) {
      if (!/no such table/i.test(String(err?.message || err))) console.warn(`D1 cleanup of ${table} after stale key removal failed`, err?.message || err);
    }
  }
  return stale.length;
}
__name(deleteD1KeysMissingFromSource, "deleteD1KeysMissingFromSource");
async function syncD1DataToSupabase(env, options = {}) {
  const useMarker = Boolean(options.useMarker);
  const full = Boolean(options.full);
  const writeWatermark = options.writeWatermark !== false;
  const includeLogs = options.includeLogs !== false;
  const includeRateWindows = options.includeRateWindows !== false;
  const bestEffort = Boolean(options.bestEffort);
  const startedAt = new Date().toISOString();
  const errors = [];
  const handleErr = (label, err) => {
    if (!bestEffort) throw err;
    const detail = diagnosticText(err?.message || err, 300) || "sync failed";
    errors.push(`${label}: ${detail}`);
    console.error(label, err);
  };
  let previousWatermark = null;
  if (useMarker) {
    try {
      previousWatermark = await getSupabaseSyncMarker(env);
    } catch (err) {
      handleErr("D1->Supabase watermark read failed", err);
    }
  }
  let settingsCount = 0;
  try {
    const settingsResult = await env.DB.prepare("SELECT key, value, updated_at FROM settings").all();
    const settingsRows = (settingsResult.results || []).filter((row) => row && row.key != null && !isInternalSettingKey(row.key)).map((row) => ({
      key: String(row.key),
      value: String(row.value ?? ""),
      updated_at: row.updated_at || new Date().toISOString()
    }));
    if (settingsRows.length) await supabaseUpsertChunked(env, "settings", settingsRows, "key", { standby: true });
    settingsCount = settingsRows.length;
  } catch (err) {
    handleErr("D1->Supabase settings sync failed", err);
  }
  let keyCount = 0;
  let deletedKeyCount = 0;
  try {
    const keyRows = await d1SelectApiKeysForSync(env.DB);
    const keys = (keyRows || []).map(normalizeApiKeyForSupabase).filter((row) => row && row.id != null);
    if (keys.length) await supabaseUpsertChunked(env, "api_keys", keys, "id", { standby: true });
    keyCount = keys.length;
    try {
      deletedKeyCount = await flushPendingKeyDeletesToSupabase(env);
    } catch (err) {
      handleErr("D1->Supabase pending key delete sync failed", err);
    }
  } catch (err) {
    handleErr("D1->Supabase API keys sync failed", err);
  }
  let logCount = 0;
  let logSyncFailed = false;
  if (includeLogs) {
    try {
      const limit = full ? recoveryLogLimit(env) : 0;
      const since = useMarker ? previousWatermark : null;
      logCount = await syncLogsD1ToSupabase(env, since, { limit });
    } catch (err) {
      logSyncFailed = true;
      handleErr("D1->Supabase log sync failed", err);
    }
  }
  let rateWindowCount = 0;
  if (includeRateWindows) {
    try {
      rateWindowCount = await syncRateWindowsD1ToSupabase(env);
    } catch (err) {
      handleErr("D1->Supabase rate-window sync failed", err);
    }
  }
  if (writeWatermark && !logSyncFailed) {
    try {
      await supabaseUpsert(env, "settings", [{
        key: D1_SUPABASE_SYNC_MARKER,
        value: startedAt,
        updated_at: startedAt
      }], "key", { standby: true });
    } catch (err) {
      handleErr("D1->Supabase watermark write failed", err);
    }
  }
  return {
    settings: settingsCount,
    keys: keyCount,
    deletedKeys: deletedKeyCount,
    logs: logCount,
    rateWindows: rateWindowCount,
    watermark: logSyncFailed ? previousWatermark : startedAt,
    errors
  };
}
__name(syncD1DataToSupabase, "syncD1DataToSupabase");
async function syncCoreD1ToSupabase(env) {
  if (!standbyMirrorEnabled(env)) return;
  await syncD1DataToSupabase(env, { useMarker: true });
}
__name(syncCoreD1ToSupabase, "syncCoreD1ToSupabase");
function scheduleStandbyCoreSync(env, ctx) {
  if (!standbyMirrorEnabled(env)) return;
  const nowMs = Date.now();
  if (standbySyncPending || nowMs - standbySyncAt < standbySyncMs(env)) return;
  standbySyncAt = nowMs;
  const task = enqueueStandbyTask(() => syncCoreD1ToSupabase(env)).then(() => {
    standbySyncLastError = null;
  }).catch((err) => {
    if (recordD1Failure(env, err)) {
      standbySyncLastError = null;
    } else {
      standbySyncLastError = diagnosticText(err?.message || err, 300);
    }
    console.error("Standby core sync failed", err);
  }).finally(() => {
    standbySyncPending = null;
  });
  standbySyncPending = task;
  try {
    ctx?.waitUntil?.(task);
  } catch {
  }
}
__name(scheduleStandbyCoreSync, "scheduleStandbyCoreSync");
async function d1BatchChunks(db, statements, size = 50) {
  for (let i = 0; i < statements.length; i += size) {
    await db.batch(statements.slice(i, i + size));
  }
}
__name(d1BatchChunks, "d1BatchChunks");
function d1UpsertRowStatement(db, table, columns, conflictColumns, row, ignoreDuplicates = false) {
  const values = columns.map((column) => row[column] ?? null);
  const placeholders = columns.map(() => "?").join(",");
  if (ignoreDuplicates) {
    return db.prepare(`INSERT OR IGNORE INTO ${table} (${columns.join(",")}) VALUES (${placeholders})`).bind(...values);
  }
  const updates = columns.filter((column) => !conflictColumns.includes(column)).map((column) => `${column}=excluded.${column}`).join(", ");
  return db.prepare(
    `INSERT INTO ${table} (${columns.join(",")}) VALUES (${placeholders}) ON CONFLICT(${conflictColumns.join(",")}) DO UPDATE SET ${updates}`
  ).bind(...values);
}
__name(d1UpsertRowStatement, "d1UpsertRowStatement");
async function upsertApiKeysToD1(db, rows) {
  const normalized = (rows || []).map(normalizeApiKeyForSupabase).filter((row) => row && row.id != null);
  if (!normalized.length) return;
  const base = ["id", "name", "key_hash", "key_prefix", "created_at", "last_used_at", "revoked_at"];
  const variants = [
    [...base, "rate_limit_rpm", "monthly_token_budget", "tokens_used_month", "usage_period", "key_secret"],
    [...base, "rate_limit_rpm", "monthly_token_budget", "tokens_used_month", "usage_period"],
    [...base, "key_secret"],
    base
  ];
  let lastErr = null;
  for (const columns of variants) {
    const statements = normalized.map((row) => d1UpsertRowStatement(db, "api_keys", columns, ["id"], row));
    try {
      await d1BatchChunks(db, statements, 50);
      return;
    } catch (err) {
      const message = String(err?.message || err);
      if (KEY_LIMIT_COLUMN_RE.test(message) || KEY_SECRET_COLUMN_RE.test(message)) {
        lastErr = err;
        continue;
      }
      throw err;
    }
  }
  if (lastErr) throw lastErr;
}
__name(upsertApiKeysToD1, "upsertApiKeysToD1");
async function insertLogsToD1(db, rows) {
  const list = (rows || []).filter((row) => row && row.id != null);
  if (!list.length) return;
  const base = ["id", "api_key_id", "model", "method", "path", "status", "duration_ms", "prompt_tokens", "completion_tokens", "total_tokens", "ip", "created_at"];
  const variants = [
    [...base, "error_message", "error_code", "error_type", "client_name", "user_agent"],
    [...base, "error_message", "error_code", "error_type"],
    base
  ];
  let lastErr = null;
  for (const columns of variants) {
    const statements = list.map((row) => {
      const normalized = Object.assign({}, row);
      if (normalized.prompt_tokens == null) normalized.prompt_tokens = 0;
      if (normalized.completion_tokens == null) normalized.completion_tokens = 0;
      if (normalized.total_tokens == null) normalized.total_tokens = 0;
      return d1UpsertRowStatement(db, "request_logs", columns, ["id"], normalized, true);
    });
    try {
      await d1BatchChunks(db, statements, 100);
      return;
    } catch (err) {
      const message = String(err?.message || err);
      if (LOG_DIAGNOSTIC_COLUMN_RE.test(message) || LOG_CLIENT_COLUMN_RE.test(message)) {
        lastErr = err;
        continue;
      }
      throw err;
    }
  }
  if (lastErr) throw lastErr;
}
__name(insertLogsToD1, "insertLogsToD1");
async function supabaseSelectApiKeysForSync(env) {
  const base = "id,name,key_hash,key_prefix,created_at,last_used_at,revoked_at,rate_limit_rpm,monthly_token_budget,tokens_used_month,usage_period";
  try {
    return await supabaseSelectPaged(env, "api_keys", { select: `${base},key_secret`, order: "id.asc" });
  } catch (err) {
    if (/key_secret/i.test(String(err?.message || err))) {
      return await supabaseSelectPaged(env, "api_keys", { select: base, order: "id.asc" });
    }
    throw err;
  }
}
__name(supabaseSelectApiKeysForSync, "supabaseSelectApiKeysForSync");
async function syncRateWindowsSupabaseToD1(env) {
  const cutoff = Math.floor(Date.now() / 6e4) - 120;
  try {
    const rows = await supabaseSelectPaged(env, "api_key_rate_windows", {
      select: "api_key_id,window_start,requests"
    });
    const active = (rows || []).filter((row) => row && row.api_key_id != null && Number(row.window_start) >= cutoff);
    if (!active.length) return 0;
    const statements = active.map((row) => d1UpsertRowStatement(env.DB, "api_key_rate_windows", ["api_key_id", "window_start", "requests"], ["api_key_id", "window_start"], {
      api_key_id: String(row.api_key_id),
      window_start: Number(row.window_start),
      requests: Number(row.requests || 0)
    }));
    await d1BatchChunks(env.DB, statements, 100);
    return active.length;
  } catch (err) {
    if (/no such table:\s*api_key_rate_windows/i.test(String(err?.message || err))) return 0;
    throw err;
  }
}
__name(syncRateWindowsSupabaseToD1, "syncRateWindowsSupabaseToD1");
async function recomputeD1StatsFromLogs(db) {
  try {
    await db.prepare(`INSERT OR REPLACE INTO gateway_stats (
      id, requests, errors, tokens, prompt_tokens, completion_tokens, total_duration_ms
    ) SELECT
      1,
      COUNT(*),
      COALESCE(SUM(CASE WHEN status >= 400 THEN 1 ELSE 0 END), 0),
      COALESCE(SUM(total_tokens), 0),
      COALESCE(SUM(prompt_tokens), 0),
      COALESCE(SUM(completion_tokens), 0),
      COALESCE(SUM(duration_ms), 0)
    FROM request_logs`).run();
  } catch (err) {
    if (!/no such table:\s*gateway_stats/i.test(String(err?.message || err))) console.error("Failed recomputing D1 gateway stats", err);
  }
  try {
    await db.batch([
      db.prepare("DELETE FROM daily_stats"),
      db.prepare(`INSERT INTO daily_stats (day, requests, tokens)
        SELECT substr(created_at, 1, 10), COUNT(*), COALESCE(SUM(total_tokens), 0)
        FROM request_logs
        WHERE created_at IS NOT NULL AND created_at <> ''
        GROUP BY substr(created_at, 1, 10)`),
      db.prepare("DELETE FROM client_stats"),
      db.prepare(`INSERT INTO client_stats (api_key_id, client_name, requests, last_seen)
        SELECT COALESCE(api_key_id, ''), client_name, COUNT(*), MAX(created_at)
        FROM request_logs
        WHERE client_name IS NOT NULL AND client_name <> ''
          AND (api_key_id IS NULL OR api_key_id = '' OR api_key_id IN (SELECT id FROM api_keys))
        GROUP BY COALESCE(api_key_id, ''), client_name`)
    ]);
  } catch (err) {
    if (!/no such table:\s*(?:daily_stats|client_stats)/i.test(String(err?.message || err))) console.error("Failed recomputing D1 rollup stats", err);
  }
}
__name(recomputeD1StatsFromLogs, "recomputeD1StatsFromLogs");
async function reconcileSupabaseToD1(env, options = {}) {
  const db = env.DB;
  const logLimit = options.logLimit !== void 0 ? Math.max(0, Math.trunc(Number(options.logLimit) || 0)) : recoveryLogLimit(env);
  const [settingsRows, apiKeyRows] = await Promise.all([
    supabaseSelectPaged(env, "settings", { select: "key,value,updated_at", order: "key.asc" }),
    supabaseSelectApiKeysForSync(env)
  ]);
  const settingStatements = (settingsRows || []).filter((row) => row && row.key != null && !isInternalSettingKey(row.key)).map((row) => d1UpsertRowStatement(db, "settings", ["key", "value", "updated_at"], ["key"], {
    key: String(row.key),
    value: String(row.value ?? ""),
    updated_at: row.updated_at || new Date().toISOString()
  }));
  if (settingStatements.length) await d1BatchChunks(db, settingStatements, 50);
  await upsertApiKeysToD1(db, apiKeyRows);
  let deletedKeyCount = 0;
  try {
    const sourceIds = new Set((apiKeyRows || []).filter((row) => row && row.id != null).map((row) => String(row.id)));
    deletedKeyCount = await deleteD1KeysMissingFromSource(env, sourceIds);
  } catch (err) {
    console.error("Supabase->D1 stale key cleanup failed; continuing", err);
  }
  const logs = await supabaseSelectPaged(env, "request_logs", {
    select: "id,api_key_id,model,method,path,status,duration_ms,prompt_tokens,completion_tokens,total_tokens,ip,created_at,error_message,error_code,error_type,client_name,user_agent",
    order: logLimit > 0 ? "created_at.desc,id.desc" : "created_at.asc,id.asc"
  }, { pageSize: 500, maxRows: logLimit });
  const logRows = Array.isArray(logs) ? logs : [];
  if (logLimit > 0) logRows.reverse();
  await insertLogsToD1(db, logRows);
  let rateWindowCount = 0;
  try {
    rateWindowCount = await syncRateWindowsSupabaseToD1(env);
  } catch (err) {
    console.error("Supabase->D1 rate-window sync failed; continuing", err);
  }
  if (logLimit === 0) await recomputeD1StatsFromLogs(db);
  return {
    settings: settingStatements.length,
    keys: (apiKeyRows || []).length,
    deletedKeys: deletedKeyCount,
    logs: logRows.length,
    rateWindows: rateWindowCount
  };
}
__name(reconcileSupabaseToD1, "reconcileSupabaseToD1");
function parseBackendMarkerRow(row) {
  if (!row || row.value == null) return null;
  const text = String(row.value).trim();
  try {
    const parsed = JSON.parse(text);
    if (parsed && (parsed.backend === "d1" || parsed.backend === "supabase")) {
      return { backend: parsed.backend, at: Number(parsed.at) || 0 };
    }
  } catch {
  }
  const lower = text.toLowerCase();
  if (lower === "d1" || lower === "supabase") return { backend: lower, at: 0 };
  return null;
}
__name(parseBackendMarkerRow, "parseBackendMarkerRow");
async function readActiveBackendMarker(env, backend) {
  try {
    if (backend === "supabase") {
      const rows = await supabaseSelect(env, "settings", {
        select: "key,value",
        key: `eq.${ACTIVE_BACKEND_SETTING}`,
        limit: "1"
      }, { standby: true });
      return parseBackendMarkerRow(Array.isArray(rows) ? rows[0] : null);
    }
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key=?").bind(ACTIVE_BACKEND_SETTING).first();
    return parseBackendMarkerRow(row);
  } catch {
    return null;
  }
}
__name(readActiveBackendMarker, "readActiveBackendMarker");
async function writeActiveBackendMarker(env, backend, activeBackend, atMs) {
  const payload = JSON.stringify({ backend: activeBackend, at: atMs });
  const updatedAt = new Date(atMs).toISOString();
  if (backend === "supabase") {
    await supabaseUpsert(env, "settings", [{
      key: ACTIVE_BACKEND_SETTING,
      value: payload,
      updated_at: updatedAt
    }], "key", { standby: true });
  } else {
    await env.DB.prepare(
      "INSERT INTO settings(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at"
    ).bind(ACTIVE_BACKEND_SETTING, payload, updatedAt).run();
  }
}
__name(writeActiveBackendMarker, "writeActiveBackendMarker");
async function markActiveBackend(env, activeBackend, atMs = Date.now()) {
  const errors = [];
  try {
    await writeActiveBackendMarker(env, activeBackend, activeBackend, atMs);
  } catch (err) {
    const detail = diagnosticText(err?.message || err, 300) || "marker write failed";
    errors.push(detail);
    console.error(`Failed writing ${activeBackend} active-backend marker`, err);
  }
  if (activeBackend === "supabase") {
    try {
      await writeActiveBackendMarker(env, "d1", activeBackend, atMs);
    } catch (err) {
      console.error("Failed writing D1 active-backend marker", err);
    }
  }
  return errors;
}
__name(markActiveBackend, "markActiveBackend");
function newestBackendMarker(...markers) {
  let latest = null;
  for (const marker of markers) {
    if (!marker) continue;
    if (!latest || marker.at > latest.at) latest = marker;
  }
  return latest;
}
__name(newestBackendMarker, "newestBackendMarker");
async function migrateD1ToSupabaseForSwitch(env) {
  await drainStandbyTasks();
  return await syncD1DataToSupabase(env, {
    full: true,
    useMarker: false,
    writeWatermark: true
  });
}
__name(migrateD1ToSupabaseForSwitch, "migrateD1ToSupabaseForSwitch");
async function migrateOnFailover(env) {
  try {
    const result = await syncD1DataToSupabase(env, {
      full: true,
      useMarker: false,
      writeWatermark: true,
      bestEffort: true
    });
    if (result.errors && result.errors.length) {
      console.error("D1->Supabase failover migration completed with errors", result.errors);
    }
    return result;
  } catch (err) {
    console.error("D1->Supabase failover migration failed", err);
    return null;
  }
}
__name(migrateOnFailover, "migrateOnFailover");
async function completeFailoverSwitch(env) {
  await drainStandbyTasks();
  await migrateOnFailover(env);
  await markActiveBackend(env, "supabase", Date.now());
  dbSwitchMigration.direction = "";
  dbSwitchMigration.done = false;
}
__name(completeFailoverSwitch, "completeFailoverSwitch");
async function ensureBackendSwitchMigration(env) {
  const override = databaseBackendOverride(env);
  const creds = supabaseCredentials(env);
  if (override === "auto" && d1Failover.active) return;
  const target = override === "supabase" && creds ? "supabase" : "d1";
  if (target === "supabase" && !creds) return;
  const directionKey = target === "supabase" ? `supabase:${creds.url}` : "d1";
  if (dbSwitchMigration.done && dbSwitchMigration.direction === directionKey) return;
  if (dbSwitchMigration.pending) return await dbSwitchMigration.pending;
  if (dbSwitchMigration.retryAt && Date.now() < dbSwitchMigration.retryAt) return;
  const task = (async () => {
    let needMigration = false;
    let latest = null;
    if (target === "supabase") {
      const [d1Marker, supabaseMarker] = await Promise.all([
        readActiveBackendMarker(env, "d1"),
        readActiveBackendMarker(env, "supabase")
      ]);
      latest = newestBackendMarker(d1Marker, supabaseMarker);
      needMigration = !latest || latest.backend !== "supabase";
    } else {
      const d1Marker = await readActiveBackendMarker(env, "d1");
      let supabaseMarker = null;
      if (override === "auto" && creds) supabaseMarker = await readActiveBackendMarker(env, "supabase");
      latest = newestBackendMarker(d1Marker, supabaseMarker);
      needMigration = Boolean(latest && latest.backend === "supabase");
      if (needMigration && !creds) needMigration = false;
    }
    const nowMs = Date.now();
    if (!needMigration) {
      if (!latest || latest.backend !== target) await markActiveBackend(env, target, nowMs);
      dbSwitchMigration.direction = directionKey;
      dbSwitchMigration.done = true;
      dbSwitchMigration.retryAt = 0;
      dbSwitchMigration.error = "";
      return;
    }
    try {
      let summary;
      if (target === "supabase") {
        summary = await migrateD1ToSupabaseForSwitch(env);
      } else {
        await drainStandbyTasks();
        summary = await reconcileSupabaseToD1(env);
      }
      const markerErrors = await markActiveBackend(env, target, nowMs);
      syncCacheScope(env);
      dbSwitchMigration.direction = directionKey;
      dbSwitchMigration.done = true;
      dbSwitchMigration.retryAt = 0;
      dbSwitchMigration.at = new Date(nowMs).toISOString();
      dbSwitchMigration.error = markerErrors[0] || "";
      dbSwitchMigration.lastCounts = summary || null;
      console.warn(`Database backend active: ${target}; data migrated automatically`, summary || {});
    } catch (err) {
      const detail = diagnosticText(err?.message || err, 300) || "migration failed";
      dbSwitchMigration.error = detail;
      dbSwitchMigration.retryAt = Date.now() + SWITCH_MIGRATION_RETRY_MS;
      console.error(`Automatic data migration before switching to ${target} failed; will retry`, err);
    }
  })().finally(() => {
    dbSwitchMigration.pending = null;
  });
  dbSwitchMigration.pending = task;
  return task;
}
__name(ensureBackendSwitchMigration, "ensureBackendSwitchMigration");
async function maybeRecoverD1(env) {
  if (!d1Failover.active) return;
  if (databaseBackendOverride(env) !== "auto" || !supabaseCredentials(env)) return;
  if (Date.now() < d1Failover.nextRetryAt) return;
  if (d1RecoveryPending) return d1RecoveryPending;
  const task = (async () => {
    try {
      await env.DB.prepare("SELECT 1 AS ok").first();
    } catch (err) {
      const nowMs = Date.now();
      if (isD1ReadLimitError(err)) {
        d1Failover.reason = "d1_quota_limit";
        d1Failover.nextRetryAt = nextUtcMidnightMs(nowMs);
      } else {
        d1Failover.nextRetryAt = nowMs + failoverRetryMs(env);
      }
      d1Failover.lastErrorAt = new Date(nowMs).toISOString();
      d1Failover.message = diagnosticText(err?.message || err, 300) || d1Failover.message;
      return;
    }
    let summary;
    try {
      await drainStandbyTasks();
      summary = await reconcileSupabaseToD1(env);
    } catch (err) {
      const nowMs = Date.now();
      d1Failover.nextRetryAt = isD1ReadLimitError(err) ? nextUtcMidnightMs(nowMs) : nowMs + failoverRetryMs(env);
      d1Failover.lastErrorAt = new Date(nowMs).toISOString();
      d1Failover.message = diagnosticText(err?.message || err, 300) || d1Failover.message;
      console.error("D1 recovery migration failed; staying on Supabase standby", err);
      return;
    }
    const nowMs = Date.now();
    const markerErrors = await markActiveBackend(env, "d1", nowMs);
    dbSwitchMigration.direction = "d1";
    dbSwitchMigration.done = true;
    dbSwitchMigration.retryAt = 0;
    dbSwitchMigration.at = new Date(nowMs).toISOString();
    dbSwitchMigration.error = markerErrors[0] || "";
    dbSwitchMigration.lastCounts = summary || null;
    d1Failover.active = false;
    d1Failover.lastRecoveredAt = new Date(nowMs).toISOString();
    d1Failover.reason = "";
    d1Failover.message = "";
    d1Failover.nextRetryAt = 0;
    standbySyncAt = 0;
    syncCacheScope(env);
    console.warn("Cloudflare D1 recovered; switching back from Supabase standby with data migrated", summary || {});
  })().finally(() => {
    d1RecoveryPending = null;
  });
  d1RecoveryPending = task;
  return task;
}
__name(maybeRecoverD1, "maybeRecoverD1");
function isWriteSql(sql) {
  return /\b(?:INSERT|UPDATE|DELETE|REPLACE|CREATE|ALTER|DROP)\b/i.test(String(sql || ""));
}
__name(isWriteSql, "isWriteSql");
function wrapD1Database(db, env, state) {
  if (!db) return db;
  const onError = (err) => {
    if (recordD1Failure(env, err)) state.failed = true;
  };
  const wrapStatement = (raw2, sql) => {
    const wrapped = { __d1raw: raw2, __d1sql: sql, bind: null, first: null, all: null, run: null, raw: null };
    wrapped.bind = (...args) => wrapStatement(raw2.bind(...args), sql);
    wrapped.first = (...args) => Promise.resolve().then(() => raw2.first(...args)).catch((err) => {
      onError(err);
      throw err;
    });
    wrapped.all = (...args) => Promise.resolve().then(() => raw2.all(...args)).catch((err) => {
      onError(err);
      throw err;
    });
    wrapped.raw = (...args) => Promise.resolve().then(() => raw2.raw(...args)).catch((err) => {
      onError(err);
      throw err;
    });
    wrapped.run = (...args) => Promise.resolve().then(() => raw2.run(...args)).then((res) => {
      if (isWriteSql(sql)) state.wrote = true;
      return res;
    }, (err) => {
      onError(err);
      throw err;
    });
    return wrapped;
  };
  const unwrap = (statement) => statement && statement.__d1raw ? statement.__d1raw : statement;
  return new Proxy(db, {
    get(target, prop) {
      if (prop === "prepare") {
        return (sql) => {
          try {
            return wrapStatement(target.prepare(sql), sql);
          } catch (err) {
            onError(err);
            throw err;
          }
        };
      }
      if (prop === "batch") {
        return (statements) => {
          const list = Array.isArray(statements) ? statements : [];
          const hasWrite = list.some((statement) => statement && statement.__d1sql && isWriteSql(statement.__d1sql));
          return Promise.resolve().then(() => target.batch(list.map(unwrap))).then((res) => {
            if (hasWrite) state.wrote = true;
            return res;
          }, (err) => {
            onError(err);
            throw err;
          });
        };
      }
      if (prop === "exec") {
        return (sql) => Promise.resolve().then(() => target.exec(sql)).then((res) => {
          state.wrote = true;
          return res;
        }, (err) => {
          onError(err);
          throw err;
        });
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    }
  });
}
__name(wrapD1Database, "wrapD1Database");
function wrapEnvWithD1Tracker(env, state) {
  if (!env || !env.DB) return env;
  const wrapped = wrapD1Database(env.DB, env, state);
  return new Proxy(env, {
    get(target, prop) {
      if (prop === "DB") return wrapped;
      return Reflect.get(target, prop, target);
    }
  });
}
__name(wrapEnvWithD1Tracker, "wrapEnvWithD1Tracker");
async function loadLatestRequestStatus(env) {
  if (supabaseConfig(env)) {
    const rows = await supabaseSelect(env, "request_logs", {
      select: "status,error_code,created_at",
      status: "neq.499",
      order: "created_at.desc",
      limit: "1"
    });
    return Array.isArray(rows) && rows[0] ? rows[0] : null;
  }
  const diagnostics = `SELECT status, error_code, created_at FROM request_logs WHERE status != 499 ORDER BY created_at DESC LIMIT 1`;
  const legacy = `SELECT status, NULL AS error_code, created_at FROM request_logs WHERE status != 499 ORDER BY created_at DESC LIMIT 1`;
  if (schemaSupported("logDiagnostics")) {
    try {
      return await env.DB.prepare(diagnostics).first();
    } catch (err) {
      if (!LOG_ERROR_CODE_COLUMN_RE.test(String(err?.message || err))) throw err;
      markSchemaMissing("logDiagnostics");
      return await env.DB.prepare(legacy).first();
    }
  }
  return await env.DB.prepare(legacy).first();
}
async function loadAdminKeysAndSettings(db) {
  const keyQueries = {
    full: `SELECT id, name, key_prefix, created_at, last_used_at, revoked_at, rate_limit_rpm, monthly_token_budget, tokens_used_month, usage_period, CASE WHEN key_secret IS NOT NULL AND key_secret <> '' THEN 1 ELSE 0 END AS has_secret FROM api_keys ORDER BY created_at DESC`,
    limits: `SELECT id, name, key_prefix, created_at, last_used_at, revoked_at, rate_limit_rpm, monthly_token_budget, tokens_used_month, usage_period, 0 AS has_secret FROM api_keys ORDER BY created_at DESC`,
    basic: `SELECT id, name, key_prefix, created_at, last_used_at, revoked_at, NULL AS rate_limit_rpm, NULL AS monthly_token_budget, NULL AS tokens_used_month, NULL AS usage_period, 0 AS has_secret FROM api_keys ORDER BY created_at DESC`
  };
  let keysMode = "full";
  let batch;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      batch = await db.batch([
        db.prepare(keyQueries[keysMode]),
        db.prepare(`SELECT key, value FROM settings WHERE key IN ('base_url','default_model','allowed_models','TOKENROUTER_API_KEY')`)
      ]);
      break;
    } catch (err) {
      const message = String(err?.message || err);
      let retry = false;
      if (keysMode === "full" && KEY_SECRET_COLUMN_RE.test(message)) {
        keysMode = "limits";
        retry = true;
      }
      if (keysMode === "limits" && /no such column:\s*(rate_limit_rpm|monthly_token_budget|tokens_used_month|usage_period)/i.test(message)) {
        keysMode = "basic";
        retry = true;
      }
      if (retry) continue;
      throw err;
    }
  }
  if (!batch) throw new Error("Could not load admin keys and settings");
  return { keys: batch[0].results || [], settings: { results: batch[1].results || [] } };
}
async function loadAdminKeysAndSettingsSupabase(env) {
  const [keyRows, settingRows] = await Promise.all([
    supabaseSelect(env, "api_keys", {
      select: "id,name,key_prefix,created_at,last_used_at,revoked_at,rate_limit_rpm,monthly_token_budget,tokens_used_month,usage_period,key_secret",
      order: "created_at.desc"
    }),
    supabaseSelect(env, "settings", {
      select: "key,value",
      key: "in.(base_url,default_model,allowed_models,TOKENROUTER_API_KEY)"
    })
  ]);
  const keys = (Array.isArray(keyRows) ? keyRows : []).map((row) => {
    const { key_secret, ...rest } = row;
    return { ...rest, has_secret: key_secret ? 1 : 0 };
  });
  return { keys, settings: { results: Array.isArray(settingRows) ? settingRows : [] } };
}
function schemaSupported(feature) {
  return schemaSupport[feature] || Date.now() >= schemaRetryAt[feature];
}
__name(schemaSupported, "schemaSupported");
function markSchemaMissing(feature) {
  schemaSupport[feature] = false;
  schemaRetryAt[feature] = Date.now() + SCHEMA_RECHECK_MS;
}
__name(markSchemaMissing, "markSchemaMissing");
function deleteKeyCacheEntry(tokenHash) {
  const entry = keyCache.get(tokenHash);
  if (!entry) return;
  keyCache.delete(tokenHash);
  if (entry.row && entry.row.id != null) {
    const id = String(entry.row.id);
    const hashes = keyCacheById.get(id);
    if (hashes) {
      hashes.delete(tokenHash);
      if (!hashes.size) keyCacheById.delete(id);
    }
  }
}
__name(deleteKeyCacheEntry, "deleteKeyCacheEntry");
function setKeyCache(tokenHash, row, expiresAt) {
  const nowMs = Date.now();
  if (keyCache.size >= KEY_CACHE_MAX && !keyCache.has(tokenHash)) {
    for (const [hash, entry] of keyCache) {
      if (entry.expiresAt <= nowMs) deleteKeyCacheEntry(hash);
      if (keyCache.size < KEY_CACHE_MAX) break;
    }
    if (keyCache.size >= KEY_CACHE_MAX) {
      const oldest = keyCache.keys().next().value;
      if (oldest !== void 0) deleteKeyCacheEntry(oldest);
    }
  }
  const previous = keyCache.get(tokenHash);
  if (previous && previous.row && (!row || String(previous.row.id) !== String(row.id))) {
    deleteKeyCacheEntry(tokenHash);
  }
  keyCache.set(tokenHash, { row, expiresAt });
  if (row && row.id != null) {
    const id = String(row.id);
    let hashes = keyCacheById.get(id);
    if (!hashes) {
      hashes = /* @__PURE__ */ new Set();
      keyCacheById.set(id, hashes);
    }
    hashes.add(tokenHash);
  }
}
__name(setKeyCache, "setKeyCache");
function invalidateKeyCacheById(keyId) {
  keyCacheVersion++;
  const id = String(keyId);
  const hashes = keyCacheById.get(id);
  if (hashes) {
    for (const hash of hashes) keyCache.delete(hash);
    hashes.clear();
    keyCacheById.delete(id);
  }
  usageCache.delete(id);
}
__name(invalidateKeyCacheById, "invalidateKeyCacheById");
function invalidateSettingsCache() {
  settingsVersion++;
  settingsCache = null;
  settingsPending = null;
}
__name(invalidateSettingsCache, "invalidateSettingsCache");
function applyCachedUsage(keyId, period, totalTokens) {
  if (totalTokens <= 0) return;
  const id = String(keyId);
  const hashes = keyCacheById.get(id);
  if (!hashes) return;
  for (const hash of hashes) {
    const entry = keyCache.get(hash);
    if (!entry || !entry.row || String(entry.row.id) !== id) continue;
    const row = entry.row;
    const used = row.usage_period === period ? Number(row.tokens_used_month || 0) : 0;
    row.tokens_used_month = used + totalTokens;
    row.usage_period = period;
    break;
  }
}
__name(applyCachedUsage, "applyCachedUsage");
var admin = new Hono3({ strict: false });
var ADMIN_AUTH_WINDOW_MS = 10 * 6e4;
var ADMIN_AUTH_MAX_FAILURES = 10;
var ADMIN_AUTH_LOCK_MS = 15 * 6e4;
var ADMIN_AUTH_MAX_ENTRIES = 5e3;
var ADMIN_SESSION_COOKIE = "gw_admin_session";
var ADMIN_SESSION_TTL_MS = 8 * 60 * 6e4;
var adminAuthAttempts = /* @__PURE__ */ new Map();
var adminSessionKeyCache = { secret: "", key: null };
var adminAllowedIpsRaw = null;
var adminAllowedIpsSet = null;
function adminAllowedIps(env) {
  const raw2 = String(env?.ADMIN_ALLOWED_IPS ?? "").trim();
  if (!raw2) return null;
  if (raw2 === adminAllowedIpsRaw) return adminAllowedIpsSet;
  adminAllowedIpsRaw = raw2;
  adminAllowedIpsSet = new Set(raw2.split(",").map((x) => x.trim()).filter(Boolean));
  return adminAllowedIpsSet;
}
__name(adminAllowedIps, "adminAllowedIps");
function adminAuthBlockedMs(ip, nowMs) {
  const entry = adminAuthAttempts.get(ip);
  if (!entry) return 0;
  if (entry.blockedUntil) {
    if (entry.blockedUntil > nowMs) return entry.blockedUntil - nowMs;
    adminAuthAttempts.delete(ip);
    return 0;
  }
  if (nowMs - entry.firstAt > ADMIN_AUTH_WINDOW_MS) adminAuthAttempts.delete(ip);
  return 0;
}
__name(adminAuthBlockedMs, "adminAuthBlockedMs");
function recordAdminAuthFailure(ip, nowMs) {
  if (adminAuthAttempts.size >= ADMIN_AUTH_MAX_ENTRIES) {
    for (const [key, entry2] of adminAuthAttempts) {
      if (entry2.blockedUntil && entry2.blockedUntil <= nowMs || !entry2.blockedUntil && nowMs - entry2.firstAt > ADMIN_AUTH_WINDOW_MS) {
        adminAuthAttempts.delete(key);
      }
      if (adminAuthAttempts.size < ADMIN_AUTH_MAX_ENTRIES) break;
    }
    if (adminAuthAttempts.size >= ADMIN_AUTH_MAX_ENTRIES) {
      const oldest = adminAuthAttempts.keys().next().value;
      if (oldest !== void 0) adminAuthAttempts.delete(oldest);
    }
  }
  let entry = adminAuthAttempts.get(ip);
  if (!entry || nowMs - entry.firstAt > ADMIN_AUTH_WINDOW_MS) {
    entry = { count: 0, firstAt: nowMs, blockedUntil: 0 };
    adminAuthAttempts.set(ip, entry);
  }
  entry.count += 1;
  if (entry.count >= ADMIN_AUTH_MAX_FAILURES) {
    entry.count = 0;
    entry.firstAt = nowMs;
    entry.blockedUntil = nowMs + ADMIN_AUTH_LOCK_MS;
  }
}
__name(recordAdminAuthFailure, "recordAdminAuthFailure");
function clearAdminAuthFailures(ip) {
  adminAuthAttempts.delete(ip);
}
__name(clearAdminAuthFailures, "clearAdminAuthFailures");
function timingSafeEqualBytes(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
__name(timingSafeEqualBytes, "timingSafeEqualBytes");
async function secureEquals(a, b) {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(String(a ?? ""))),
    crypto.subtle.digest("SHA-256", encoder.encode(String(b ?? "")))
  ]);
  return timingSafeEqualBytes(new Uint8Array(ha), new Uint8Array(hb));
}
__name(secureEquals, "secureEquals");
function parseBasicAuth(header) {
  const value = String(header || "").trim();
  if (!value || value.length > 4096) return null;
  const match2 = /^Basic\s+([A-Za-z0-9+/=]+)\s*$/i.exec(value);
  if (!match2 || match2[1].length > 2048) return null;
  let decoded;
  try {
    const binary = atob(match2[1]);
    if (binary.length > 1024) return null;
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
    decoded = new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
  const colon = decoded.indexOf(":");
  if (colon < 0) return null;
  return { username: decoded.slice(0, colon), password: decoded.slice(colon + 1) };
}
__name(parseBasicAuth, "parseBasicAuth");
function isAdminApiPath(path) {
  return path === "/admin/api" || path.startsWith("/admin/api/");
}
__name(isAdminApiPath, "isAdminApiPath");
function bytesToBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
__name(bytesToBase64Url, "bytesToBase64Url");
function base64UrlToBytes(value) {
  if (!value || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  try {
    const binary = atob(padded);
    return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  } catch {
    return null;
  }
}
__name(base64UrlToBytes, "base64UrlToBytes");
async function adminSessionKey(adminUser, adminPassword) {
  const secret = adminUser + "\n" + adminPassword;
  if (adminSessionKeyCache.secret === secret && adminSessionKeyCache.key) return adminSessionKeyCache.key;
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode("llm-cloudflare-gateway/admin-session-v1\n" + secret));
  const key = await crypto.subtle.importKey("raw", digest, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  adminSessionKeyCache = { secret, key };
  return key;
}
__name(adminSessionKey, "adminSessionKey");
async function createAdminSessionToken(adminUser, adminPassword) {
  const issuedAt = Date.now();
  const expiresAt = issuedAt + ADMIN_SESSION_TTL_MS;
  const payload = { sub: adminUser, iat: issuedAt, exp: expiresAt };
  const payloadB64 = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await adminSessionKey(adminUser, adminPassword);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  return { token: payloadB64 + "." + bytesToBase64Url(new Uint8Array(signature)), expiresAt };
}
__name(createAdminSessionToken, "createAdminSessionToken");
async function verifyAdminSessionToken(adminUser, adminPassword, token) {
  if (!token || typeof token !== "string" || token.length > 2048) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, signatureB64] = parts;
  if (!payloadB64 || payloadB64.length > 1024 || !signatureB64 || signatureB64.length > 128) return null;
  const signature = base64UrlToBytes(signatureB64);
  if (!signature || signature.length !== 32) return null;
  try {
    const key = await adminSessionKey(adminUser, adminPassword);
    const valid = await crypto.subtle.verify("HMAC", key, signature, encoder.encode(payloadB64));
    if (!valid) return null;
  } catch {
    return null;
  }
  const payloadBytes = base64UrlToBytes(payloadB64);
  if (!payloadBytes) return null;
  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return null;
  }
  if (!payload || typeof payload !== "object" || payload.sub !== adminUser) return null;
  const nowMs = Date.now();
  const issuedAt = Number(payload.iat);
  const expiresAt = Number(payload.exp);
  if (!Number.isFinite(issuedAt) || !Number.isFinite(expiresAt)) return null;
  if (expiresAt <= nowMs || issuedAt > nowMs + 6e4 || expiresAt - issuedAt > ADMIN_SESSION_TTL_MS + 6e4) return null;
  return payload;
}
__name(verifyAdminSessionToken, "verifyAdminSessionToken");
function getCookieValue(header, name) {
  if (!header) return null;
  for (const part of String(header).split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    return part.slice(separator + 1).trim();
  }
  return null;
}
__name(getCookieValue, "getCookieValue");
function adminSessionCookie(c, token, maxAgeSeconds) {
  let requestProtocol = "https:";
  try {
    requestProtocol = new URL(c.req.url).protocol;
  } catch {
  }
  const attributes = [
    ADMIN_SESSION_COOKIE + "=" + token,
    "Path=/admin",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=" + maxAgeSeconds
  ];
  if (requestProtocol === "https:") attributes.push("Secure");
  return attributes.join("; ");
}
__name(adminSessionCookie, "adminSessionCookie");
async function resolveAdminSession(c, adminUser, adminPassword) {
  const token = getCookieValue(c.req.header("Cookie"), ADMIN_SESSION_COOKIE);
  if (!token) return null;
  return verifyAdminSessionToken(adminUser, adminPassword, token);
}
__name(resolveAdminSession, "resolveAdminSession");
admin.use("*", async (c, next) => {
  const adminUser = String(c.env.ADMIN_USER ?? "admin").trim() || "admin";
  const adminPassword = String(c.env.ADMIN_PASSWORD ?? "");
  if (!adminPassword) {
    const message = "Admin access is not configured. Set ADMIN_USER and ADMIN_PASSWORD as Worker secrets (or in .dev.vars locally).";
    if (isAdminApiPath(c.req.path)) return json(c, { error: { message, type: "configuration_error", code: "admin_not_configured" } }, 503);
    return c.text(message, 503);
  }
  const allowedIps = adminAllowedIps(c.env);
  const clientIp = getClientIp(c);
  if (allowedIps && (!clientIp || !allowedIps.has(clientIp))) {
    if (isAdminApiPath(c.req.path)) return json(c, { error: { message: "Admin access is not allowed from this IP address", type: "authentication_error", code: "admin_ip_not_allowed" } }, 403);
    return c.text("Admin access is not allowed from this IP address.", 403);
  }
  const throttleKey = clientIp || "unknown";
  const nowMs = Date.now();
  const blockedMs = adminAuthBlockedMs(throttleKey, nowMs);
  if (blockedMs > 0) {
    const retryAfter = Math.max(1, Math.ceil(blockedMs / 1e3));
    c.header("Retry-After", String(retryAfter));
    if (isAdminApiPath(c.req.path)) return json(c, { error: { message: "Too many failed admin authentication attempts. Try again later.", type: "rate_limit_error", code: "admin_auth_rate_limited", retry_after: retryAfter } }, 429);
    return c.text("Too many failed admin authentication attempts. Try again later.", 429);
  }
  const path = c.req.path;
  const routePath = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const method = c.req.method.toUpperCase();
  const isAdminPage = routePath === "/admin" && (method === "GET" || method === "HEAD");
  const isSessionStatus = routePath === "/admin/api/session" && (method === "GET" || method === "HEAD");
  const isLoginRoute = routePath === "/admin/api/login" && method === "POST";
  const isLogoutRoute = routePath === "/admin/api/logout" && method === "POST";
  if (isAdminPage || isSessionStatus || isLoginRoute || isLogoutRoute) return next();
  const authHeader = c.req.header("Authorization");
  let authenticated = false;
  if (authHeader) {
    const credentials = parseBasicAuth(authHeader);
    if (credentials) {
      const [userOk, passwordOk] = await Promise.all([
        secureEquals(credentials.username, adminUser),
        secureEquals(credentials.password, adminPassword)
      ]);
      authenticated = userOk && passwordOk;
    }
    if (!authenticated) {
      recordAdminAuthFailure(throttleKey, Date.now());
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
  } else {
    authenticated = Boolean(await resolveAdminSession(c, adminUser, adminPassword));
  }
  if (!authenticated) {
    if (isAdminApiPath(path)) return json(c, { error: { message: "Admin authentication required", type: "authentication_error", code: "admin_auth_required", hint: "Sign in at /admin or send HTTP Basic Auth credentials." } }, 401);
    return c.text("Admin authentication required.", 401);
  }
  clearAdminAuthFailures(throttleKey);
  return next();
});
admin.use("/api/*", async (c, next) => {
  const method = c.req.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const requestUrl = new URL(c.req.url);
    const origin = c.req.header("Origin");
    if (origin) {
      let originValue = "";
      try {
        originValue = new URL(origin).origin;
      } catch {
      }
      if (originValue !== requestUrl.origin) return json(c, { error: { message: "Cross-origin admin request rejected", type: "invalid_request_error", code: "admin_cross_origin" } }, 403);
    }
    const fetchSite = c.req.header("Sec-Fetch-Site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return json(c, { error: { message: "Cross-site admin request rejected", type: "invalid_request_error", code: "admin_cross_site" } }, 403);
    const contentType = c.req.header("Content-Type") || "";
    if (method !== "DELETE" && !/^application\/json\b/i.test(contentType)) {
      return json(c, { error: { message: "Admin write requests must use Content-Type: application/json", type: "invalid_request_error", code: "admin_json_required" } }, 415);
    }
  }
  await next();
});
var corsPolicyRaw = null;
var corsPolicyValue = { wildcard: true, origins: null };
function corsPolicy(env) {
  const raw2 = String(env?.CORS_ORIGIN ?? "*").trim() || "*";
  if (raw2 === corsPolicyRaw) return corsPolicyValue;
  if (raw2 === "*") {
    corsPolicyRaw = raw2;
    corsPolicyValue = { wildcard: true, origins: null };
    return corsPolicyValue;
  }
  const origins = /* @__PURE__ */ new Set();
  for (const entry of raw2.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") continue;
      if (parsed.username || parsed.password || parsed.search || parsed.hash) continue;
      if (parsed.pathname && parsed.pathname !== "/") continue;
      origins.add(parsed.origin);
    } catch {
    }
  }
  corsPolicyRaw = raw2;
  corsPolicyValue = { wildcard: false, origins };
  return corsPolicyValue;
}
__name(corsPolicy, "corsPolicy");
function corsAllowOrigin(c) {
  const policy = corsPolicy(c.env);
  if (policy.wildcard) return "*";
  const origin = c.req.header("Origin");
  if (!origin || origin === "null") return null;
  return policy.origins.has(origin) ? origin : null;
}
__name(corsAllowOrigin, "corsAllowOrigin");
app.use("*", async (c, next) => {
  const path = c.req.path;
  if (path !== "/v1" && !path.startsWith("/v1/")) return next();
  const policy = corsPolicy(c.env);
  const allowOrigin = corsAllowOrigin(c);
  const applyHeaders = /* @__PURE__ */ __name((headers) => {
    if (!policy.wildcard) addVaryHeader(headers, "Origin");
    if (!allowOrigin) return;
    headers.set("Access-Control-Allow-Origin", allowOrigin);
    headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type, x-api-key, anthropic-version, anthropic-beta, X-Gateway-Client");
    headers.set("Access-Control-Expose-Headers", "Retry-After");
    headers.set("Access-Control-Max-Age", "86400");
  }, "applyHeaders");
  if (c.req.method === "OPTIONS") {
    const headers = new Headers();
    applyHeaders(headers);
    return new Response(null, { status: 204, headers });
  }
  await next();
  try {
    applyHeaders(c.res.headers);
  } catch (err) {
    console.error("Failed to apply CORS headers", err);
  }
});
admin.get("/", (c) => serveVersionedHtml(c, dashboardHtml, PAGE_CACHE_NONE));
admin.get("/api/session", async (c) => {
  const adminUser = String(c.env.ADMIN_USER ?? "admin").trim() || "admin";
  const adminPassword = String(c.env.ADMIN_PASSWORD ?? "");
  const session = await resolveAdminSession(c, adminUser, adminPassword);
  if (!session) return json(c, { authenticated: false });
  return json(c, { authenticated: true, user: session.sub, expires_at: new Date(session.exp).toISOString() });
});
admin.post("/api/login", async (c) => {
  const parsedBody = await readJsonLimited(c, 16384);
  if (parsedBody.error) return json(c, { error: { message: "Request body too large", type: "invalid_request_error", code: "payload_too_large" } }, 413);
  const body = parsedBody.value && typeof parsedBody.value === "object" ? parsedBody.value : {};
  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password || username.length > 256 || password.length > 1024) {
    return json(c, { error: { message: "Username and password are required", type: "invalid_request_error", code: "invalid_credentials" } }, 400);
  }
  const adminUser = String(c.env.ADMIN_USER ?? "admin").trim() || "admin";
  const adminPassword = String(c.env.ADMIN_PASSWORD ?? "");
  const throttleKey = getClientIp(c) || "unknown";
  const [userOk, passwordOk] = await Promise.all([
    secureEquals(username, adminUser),
    secureEquals(password, adminPassword)
  ]);
  if (!(userOk && passwordOk)) {
    recordAdminAuthFailure(throttleKey, Date.now());
    await new Promise((resolve) => setTimeout(resolve, 160));
    const blockedMs = adminAuthBlockedMs(throttleKey, Date.now());
    if (blockedMs > 0) {
      const retryAfter = Math.max(1, Math.ceil(blockedMs / 1e3));
      c.header("Retry-After", String(retryAfter));
      return json(c, {
        error: { message: "Too many failed admin authentication attempts. Try again later.", type: "rate_limit_error", code: "admin_auth_rate_limited" },
        retry_after: retryAfter
      }, 429);
    }
    return json(c, { error: { message: "Invalid username or password", type: "authentication_error", code: "invalid_credentials" } }, 401);
  }
  clearAdminAuthFailures(throttleKey);
  const session = await createAdminSessionToken(adminUser, adminPassword);
  c.header("Set-Cookie", adminSessionCookie(c, session.token, Math.floor(ADMIN_SESSION_TTL_MS / 1e3)));
  return json(c, { success: true, user: adminUser, expires_at: new Date(session.expiresAt).toISOString() });
});
admin.post("/api/logout", (c) => {
  c.header("Set-Cookie", adminSessionCookie(c, "", 0));
  return json(c, { success: true });
});
admin.get("/api/overview", async (c) => {
  const activitySince = new Date(Date.now() - 13 * 864e5).toISOString().slice(0, 10);
  if (supabaseConfig(c.env)) {
    try {
      const [base, analytics] = await Promise.all([
        loadAdminKeysAndSettingsSupabase(c.env),
        supabaseRpc(c.env, "gateway_admin_overview", { p_activity_since: activitySince })
      ]);
      const analyticsData = analytics && typeof analytics === "object" ? analytics : {};
      const totalsRow = analyticsData.totals && typeof analyticsData.totals === "object" ? analyticsData.totals : {};
      const requestCount = Number(totalsRow.requests || 0);
      const totals = {
        requests: requestCount,
        errors: Number(totalsRow.errors || 0),
        tokens: Number(totalsRow.tokens || 0),
        prompt_tokens: Number(totalsRow.prompt_tokens || 0),
        completion_tokens: Number(totalsRow.completion_tokens || 0),
        avg_duration_ms: totalsRow.total_duration_ms != null ? requestCount ? Math.round(Number(totalsRow.total_duration_ms || 0) / requestCount) : 0 : Math.round(Number(totalsRow.avg_duration_ms || 0))
      };
      const settingsMap = Object.fromEntries((base.settings?.results || []).map((x) => [x.key, x.value]));
      const providerKey = settingsMap.TOKENROUTER_API_KEY;
      delete settingsMap.TOKENROUTER_API_KEY;
      settingsMap.allowed_models = parseStoredModels(settingsMap.allowed_models).join(", ");
      const keyNames = keyNameMap(base.keys);
      const recentRows = (Array.isArray(analyticsData.requests) ? analyticsData.requests : []).map((row) => decorateLogRow(row, keyNames));
      let lastErrorRow = recentRows.find((row) => Number(row.status || 0) >= 400) || null;
      if (!lastErrorRow) {
        try {
          const olderErrors = await supabaseSelect(c.env, "request_logs", {
            select: "id,api_key_id,model,method,path,status,duration_ms,prompt_tokens,completion_tokens,total_tokens,ip,created_at,error_message,error_code,error_type,client_name,user_agent",
            status: "gte.400",
            order: "created_at.desc",
            limit: "1"
          });
          if (Array.isArray(olderErrors) && olderErrors[0]) lastErrorRow = decorateLogRow(olderErrors[0], keyNames);
        } catch (err) {
          console.warn("Supabase latest error lookup failed", err?.message || err);
        }
      }
      const clientRows = Array.isArray(analyticsData.clients) ? analyticsData.clients : [];
      return json(c, {
        totals,
        requests: recentRows,
        last_error: lastErrorRow,
        keys: base.keys,
        clients: clientRows.map((row) => ({
          api_key_id: row.api_key_id || null,
          client_name: row.client_name || "Unknown",
          requests: Number(row.requests || 0),
          last_seen: row.last_seen || null
        })),
        settings: settingsMap,
        activity: Array.isArray(analyticsData.activity) ? analyticsData.activity : [],
        provider_key_configured: Boolean(validProviderKey(providerKey) || validProviderKey(c.env.PROVIDER_API_KEY) || validProviderKey(c.env.TOKENROUTER_API_KEY)),
        database: databaseStatus(c.env)
      });
    } catch (err) {
      if (isD1ReadLimitError(err)) throw err;
      console.error("Failed loading Supabase overview", err);
      return json(c, {
        error: {
          message: "Analytics database (Supabase) is unavailable. Check the Worker's SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY secrets.",
          type: "server_error",
          code: "supabase_unavailable",
          hint: "Verify the Supabase project is active and that supabase/schema.sql has been applied."
        },
        database: databaseStatus(c.env)
      }, 503);
    }
  }
  const totalsQueries = {
    stats: `SELECT requests, errors, tokens, prompt_tokens, completion_tokens, total_duration_ms FROM gateway_stats WHERE id = 1`,
    aggregate: `SELECT COUNT(*) requests, COALESCE(SUM(CASE WHEN status >= 400 THEN 1 ELSE 0 END),0) errors, COALESCE(SUM(total_tokens),0) tokens, COALESCE(SUM(prompt_tokens),0) prompt_tokens, COALESCE(SUM(completion_tokens),0) completion_tokens, COALESCE(AVG(duration_ms),0) avg_duration_ms FROM request_logs`
  };
  const keyQueries = {
    full: `SELECT id, name, key_prefix, created_at, last_used_at, revoked_at, rate_limit_rpm, monthly_token_budget, tokens_used_month, usage_period, CASE WHEN key_secret IS NOT NULL AND key_secret <> '' THEN 1 ELSE 0 END AS has_secret FROM api_keys ORDER BY created_at DESC`,
    limits: `SELECT id, name, key_prefix, created_at, last_used_at, revoked_at, rate_limit_rpm, monthly_token_budget, tokens_used_month, usage_period, 0 AS has_secret FROM api_keys ORDER BY created_at DESC`,
    basic: `SELECT id, name, key_prefix, created_at, last_used_at, revoked_at, NULL AS rate_limit_rpm, NULL AS monthly_token_budget, NULL AS tokens_used_month, NULL AS usage_period, 0 AS has_secret FROM api_keys ORDER BY created_at DESC`
  };
  const recentQueries = {
    full: `SELECT id, api_key_id, model, method, path, status, duration_ms, prompt_tokens, completion_tokens, total_tokens, ip, created_at, error_message, error_code, error_type, client_name, user_agent FROM request_logs ORDER BY created_at DESC LIMIT 50`,
    diagnostics: `SELECT id, api_key_id, model, method, path, status, duration_ms, prompt_tokens, completion_tokens, total_tokens, ip, created_at, error_message, error_code, error_type, NULL AS client_name, NULL AS user_agent FROM request_logs ORDER BY created_at DESC LIMIT 50`,
    legacy: `SELECT id, api_key_id, model, method, path, status, duration_ms, prompt_tokens, completion_tokens, total_tokens, ip, created_at, NULL AS error_message, NULL AS error_code, NULL AS error_type, NULL AS client_name, NULL AS user_agent FROM request_logs ORDER BY created_at DESC LIMIT 50`
  };
  const activityQueries = {
    tables: `SELECT day, requests, tokens FROM daily_stats WHERE day >= ? ORDER BY day`,
    none: `SELECT NULL AS day, 0 AS requests, 0 AS tokens WHERE 0`
  };
  let totalsMode = "stats";
  let keysMode = "full";
  let recentMode = !schemaSupported("logDiagnostics") ? "legacy" : schemaSupported("logClient") ? "full" : "diagnostics";
  let statsTablesMode = schemaSupported("statsTables") ? "tables" : "none";
  let batch;
  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      batch = await c.env.DB.batch([
        c.env.DB.prepare(totalsQueries[totalsMode]),
        c.env.DB.prepare(recentQueries[recentMode]),
        c.env.DB.prepare(keyQueries[keysMode]),
        c.env.DB.prepare(`SELECT key, value FROM settings WHERE key IN ('base_url','default_model','allowed_models','TOKENROUTER_API_KEY')`),
        statsTablesMode === "tables" ? c.env.DB.prepare(activityQueries.tables).bind(activitySince) : c.env.DB.prepare(activityQueries.none)
      ]);
      break;
    } catch (err) {
      const message = String(err?.message || err);
      let retry = false;
      if (totalsMode === "stats" && /no such table:\s*gateway_stats/i.test(message)) {
        totalsMode = "aggregate";
        retry = true;
      }
      if (keysMode === "full" && KEY_SECRET_COLUMN_RE.test(message)) {
        keysMode = "limits";
        retry = true;
      }
      if (keysMode === "limits" && /no such column:\s*(rate_limit_rpm|monthly_token_budget|tokens_used_month|usage_period)/i.test(message)) {
        keysMode = "basic";
        retry = true;
      }
      if (recentMode === "full" && LOG_CLIENT_COLUMN_RE.test(message)) {
        markSchemaMissing("logClient");
        recentMode = "diagnostics";
        retry = true;
      }
      if (recentMode === "diagnostics" && LOG_DIAGNOSTIC_COLUMN_RE.test(message)) {
        markSchemaMissing("logDiagnostics");
        recentMode = "legacy";
        retry = true;
      }
      if (statsTablesMode === "tables" && STATS_TABLE_RE.test(message)) {
        markSchemaMissing("statsTables");
        statsTablesMode = "none";
        retry = true;
      }
      if (retry) continue;
      throw err;
    }
  }
  if (!batch) throw new Error("Could not load gateway overview");
  let [totalsResult, recent, keys, settings, activity] = batch;
  if (totalsMode === "stats") {
    const statsRow = totalsResult.results?.[0];
    if (!statsRow || Number(statsRow.requests || 0) === 0) {
      const fallback = await c.env.DB.prepare(totalsQueries.aggregate).all();
      if (fallback.results && fallback.results.length) totalsResult = { results: fallback.results };
    }
  }
  const totalsRow = totalsResult.results?.[0] || {};
  const requestCount = Number(totalsRow.requests || 0);
  const totals = {
    requests: requestCount,
    errors: Number(totalsRow.errors || 0),
    tokens: Number(totalsRow.tokens || 0),
    prompt_tokens: Number(totalsRow.prompt_tokens || 0),
    completion_tokens: Number(totalsRow.completion_tokens || 0),
    avg_duration_ms: totalsRow.total_duration_ms != null ? requestCount ? Math.round(Number(totalsRow.total_duration_ms || 0) / requestCount) : 0 : Math.round(Number(totalsRow.avg_duration_ms || 0))
  };
  const settingsMap = Object.fromEntries(settings.results.map((x) => [x.key, x.value]));
  const providerKey = settingsMap.TOKENROUTER_API_KEY;
  delete settingsMap.TOKENROUTER_API_KEY;
  settingsMap.allowed_models = parseStoredModels(settingsMap.allowed_models).join(", ");
  const recentKeyNames = keyNameMap(keys.results);
  const recentRows = (recent.results || []).map((row) => decorateLogRow(row, recentKeyNames));
  let lastErrorRow = recentRows.find((row) => Number(row.status || 0) >= 400) || null;
  if (!lastErrorRow) {
    let errorMode = recentMode;
    for (let attempt = 0; attempt < 3; attempt++) {
      const sql = recentQueries[errorMode].replace(
        "FROM request_logs ORDER BY created_at DESC LIMIT 50",
        "FROM request_logs WHERE status >= 400 ORDER BY created_at DESC LIMIT 1"
      );
      try {
        const result = await c.env.DB.prepare(sql).all();
        const row = result.results?.[0];
        if (row) lastErrorRow = decorateLogRow(row, recentKeyNames);
        break;
      } catch (err) {
        const message = String(err?.message || err);
        if (errorMode === "full" && LOG_CLIENT_COLUMN_RE.test(message)) {
          markSchemaMissing("logClient");
          errorMode = "diagnostics";
          continue;
        }
        if (errorMode !== "legacy" && LOG_DIAGNOSTIC_COLUMN_RE.test(message)) {
          markSchemaMissing("logDiagnostics");
          errorMode = "legacy";
          continue;
        }
        console.warn("Latest error lookup failed", err);
        break;
      }
    }
  }
  let clientRows = [];
  let clientsFromTable = false;
  if (schemaSupported("statsTables")) {
    try {
      const clientsResult = await c.env.DB.prepare(
        `SELECT api_key_id, client_name, requests, last_seen FROM client_stats ORDER BY last_seen DESC LIMIT 200`
      ).all();
      clientRows = clientsResult.results || [];
      clientsFromTable = true;
    } catch (err) {
      const message = String(err?.message || err);
      if (STATS_TABLE_RE.test(message)) markSchemaMissing("statsTables");
      else console.error("Failed loading client breakdown", err);
    }
  }
  if (!clientsFromTable) {
    const activeKeyIds = new Set((keys.results || []).filter((k) => k && k.id != null).map((k) => String(k.id)));
    const seenClients = /* @__PURE__ */ new Map();
    for (const row of recentRows) {
      if (row.api_key_id && !activeKeyIds.has(String(row.api_key_id))) continue;
      const name = row.client_name;
      if (!name) continue;
      const cacheKey = `${row.api_key_id || ""}\u0000${name}`;
      const entry = seenClients.get(cacheKey) || { api_key_id: row.api_key_id || null, client_name: name, requests: 0, last_seen: row.created_at || null };
      entry.requests += 1;
      if (!entry.last_seen || row.created_at && row.created_at > entry.last_seen) entry.last_seen = row.created_at;
      seenClients.set(cacheKey, entry);
    }
    clientRows = Array.from(seenClients.values()).sort((a, b) => String(b.last_seen || "").localeCompare(String(a.last_seen || "")));
  }
  return json(c, {
    totals,
    requests: recentRows,
    last_error: lastErrorRow,
    keys: keys.results,
    clients: clientRows.map((row) => ({
      api_key_id: row.api_key_id || null,
      client_name: row.client_name || "Unknown",
      requests: Number(row.requests || 0),
      last_seen: row.last_seen || null
    })),
    settings: settingsMap,
    activity: activity.results || [],
    provider_key_configured: Boolean(validProviderKey(providerKey) || validProviderKey(c.env.PROVIDER_API_KEY) || validProviderKey(c.env.TOKENROUTER_API_KEY)),
    database: databaseStatus(c.env)
  });
});
admin.post("/api/keys", async (c) => {
  const parsedBody = await readJsonLimited(c, 32768);
  if (parsedBody.error) return json(c, { error: "Request body too large" }, 413);
  const body = parsedBody.value || {};
  const name = String(body.name || "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 80);
  if (!name) return json(c, { error: "Key name is required" }, 400);
  const rpm = parseLimit(body.rate_limit_rpm, 1e6);
  if (!rpm.ok) return json(c, { error: "Rate limit must be a non-negative integer" }, 400);
  const budget = parseLimit(body.monthly_token_budget, 1e12);
  if (!budget.ok) return json(c, { error: "Monthly token budget must be a non-negative integer" }, 400);
  const raw2 = `sk-ozollm-${randomKeyBody(24)}`;
  const id = crypto.randomUUID();
  const keyHash = await sha2562(raw2);
  const createdAt = now();
  let inserted;
  if (supabaseConfig(c.env)) {
    await supabaseInsert(c.env, "api_keys", {
      id,
      name,
      key_hash: keyHash,
      key_prefix: raw2.slice(0, 18),
      key_secret: raw2,
      created_at: createdAt,
      rate_limit_rpm: rpm.value,
      monthly_token_budget: budget.value,
      tokens_used_month: 0
    });
    inserted = { ok: true, secret: true };
  } else {
    inserted = await insertApiKey(c.env.DB, {
      id,
      name,
      keyHash,
      keyPrefix: raw2.slice(0, 18),
      secret: raw2,
      createdAt,
      rpm: rpm.value,
      budget: budget.value
    });
    if (!inserted.ok) {
      if (KEY_LIMIT_COLUMN_RE.test(String(inserted.error?.message || inserted.error))) {
        return json(c, { error: "Database migration 0004 is required before setting per-key limits" }, 503);
      }
      throw inserted.error;
    }
    if (standbyMirrorConfigured(c.env)) {
      const mirrorRow = {
        id,
        name,
        key_hash: keyHash,
        key_prefix: raw2.slice(0, 18),
        created_at: createdAt,
        last_used_at: null,
        revoked_at: null,
        rate_limit_rpm: inserted.limits ? rpm.value : 0,
        monthly_token_budget: inserted.limits ? budget.value : 0,
        tokens_used_month: 0,
        usage_period: null
      };
      if (inserted.secret) mirrorRow.key_secret = raw2;
      waitUntil(c, mirrorKeyRowToSupabase(c.env, mirrorRow));
    }
  }
  await notifyAdminChanged(c.env);
  return json(c, {
    id,
    name,
    api_key: raw2,
    rate_limit_rpm: rpm.value,
    monthly_token_budget: budget.value,
    recoverable: inserted.secret,
    warning: inserted.secret ? "This key can be viewed again from the API keys table by an admin." : "Copy this key now. It cannot be shown again until it is rotated."
  }, 201);
});
admin.get("/api/keys/:id/secret", async (c) => {
  const id = c.req.param("id");
  let row;
  if (supabaseConfig(c.env)) {
    const rows = await supabaseSelect(c.env, "api_keys", {
      select: "id,name,key_prefix,key_secret,created_at,last_used_at,revoked_at",
      id: `eq.${id}`,
      limit: "1"
    });
    row = Array.isArray(rows) ? rows[0] : null;
  } else {
    try {
      row = await c.env.DB.prepare(
        "SELECT id, name, key_prefix, key_secret, created_at, last_used_at, revoked_at FROM api_keys WHERE id=?"
      ).bind(id).first();
    } catch (err) {
      if (!KEY_SECRET_COLUMN_RE.test(String(err?.message || err))) throw err;
      row = await c.env.DB.prepare(
        "SELECT id, name, key_prefix, created_at, last_used_at, revoked_at FROM api_keys WHERE id=?"
      ).bind(id).first();
      if (row) row.key_secret = null;
    }
  }
  if (!row) return json(c, { error: { message: "API key not found", code: "key_not_found" } }, 404);
  if (!row.key_secret) {
    return json(c, {
      id: row.id,
      name: row.name,
      key_prefix: row.key_prefix,
      created_at: row.created_at,
      last_used_at: row.last_used_at,
      revoked_at: row.revoked_at,
      available: false,
      legacy: true,
      message: "This key was created before key recovery was enabled, so its secret was never stored. Rotate the key to issue a new recoverable secret; the old secret stops working immediately."
    });
  }
  return json(c, {
    id: row.id,
    name: row.name,
    key_prefix: row.key_prefix,
    api_key: row.key_secret,
    created_at: row.created_at,
    last_used_at: row.last_used_at,
    revoked_at: row.revoked_at,
    available: true
  });
});
admin.post("/api/keys/:id/rotate", async (c) => {
  const id = c.req.param("id");
  const useSupabase = Boolean(supabaseConfig(c.env));
  const existing = useSupabase
    ? (await supabaseSelect(c.env, "api_keys", { select: "id,name,key_prefix,revoked_at", id: `eq.${id}`, limit: "1" }))?.[0]
    : await d1SelectApiKeyRow(c.env.DB, id);
  if (!existing) return json(c, { error: { message: "API key not found", code: "key_not_found" } }, 404);
  if (existing.revoked_at) return json(c, { error: { message: "Revoked keys cannot be rotated. Create a new key instead.", code: "key_revoked" } }, 409);
  const raw2 = `sk-ozollm-${randomKeyBody(24)}`;
  const keyHash = await sha2562(raw2);
  let changed = false;
  if (useSupabase) {
    const rows = await supabaseUpdate(
      c.env,
      "api_keys",
      { id: `eq.${id}`, revoked_at: "is.null" },
      { key_hash: keyHash, key_prefix: raw2.slice(0, 18), key_secret: raw2 },
      { prefer: "return=representation" }
    );
    changed = Array.isArray(rows) && rows.length > 0;
  } else {
    let result;
    try {
      result = await c.env.DB.prepare("UPDATE api_keys SET key_hash=?, key_prefix=?, key_secret=? WHERE id=? AND revoked_at IS NULL").bind(keyHash, raw2.slice(0, 18), raw2, id).run();
    } catch (err) {
      if (KEY_SECRET_COLUMN_RE.test(String(err?.message || err))) {
        return json(c, { error: { message: "Database migration 0006 is required before rotating keys with secret recovery.", code: "migration_required" } }, 503);
      }
      throw err;
    }
    changed = result.meta.changes > 0;
  }
  if (!changed) return json(c, { error: { message: "Revoked keys cannot be rotated. Create a new key instead.", code: "key_revoked" } }, 409);
  invalidateKeyCacheById(id);
  if (!useSupabase && standbyMirrorConfigured(c.env)) {
    const mirrorRow = Object.assign({}, existing, {
      key_hash: keyHash,
      key_prefix: raw2.slice(0, 18),
      key_secret: raw2
    });
    waitUntil(c, mirrorKeyRowToSupabase(c.env, mirrorRow));
  }
  await notifyAdminChanged(c.env);
  return json(c, {
    success: true,
    id,
    name: existing.name,
    api_key: raw2,
    key_prefix: raw2.slice(0, 18),
    warning: "The previous secret stopped working. This new secret can be viewed again from the API keys table."
  });
});
admin.post("/api/keys/:id/tokens", async (c) => {
  const parsedBody = await readJsonLimited(c, 16384);
  if (parsedBody.error) return json(c, { error: { message: "Request body too large", code: "payload_too_large" } }, 413);
  const body = parsedBody.value && typeof parsedBody.value === "object" && !Array.isArray(parsedBody.value) ? parsedBody.value : {};
  const rawAmount = body.amount !== void 0 ? body.amount : body.tokens;
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
    return json(c, { error: { message: "Token amount must be a positive whole number", code: "invalid_amount" } }, 400);
  }
  if (amount > 1e12) {
    return json(c, { error: { message: "Token amount is too large (maximum 1,000,000,000,000)", code: "invalid_amount" } }, 400);
  }
  const id = c.req.param("id");
  const useSupabase = Boolean(supabaseConfig(c.env));
  const period = (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
  let topped;
  for (let attempt = 0; attempt < 5 && !topped; attempt++) {
    let existing;
    if (useSupabase) {
      existing = (await supabaseSelect(c.env, "api_keys", {
        select: "id,name,key_prefix,revoked_at,monthly_token_budget,tokens_used_month,usage_period",
        id: `eq.${id}`,
        limit: "1"
      }))?.[0];
    } else {
      try {
        existing = await c.env.DB.prepare(
          "SELECT id, name, key_prefix, revoked_at, monthly_token_budget, tokens_used_month, usage_period FROM api_keys WHERE id=?"
        ).bind(id).first();
      } catch (err) {
        if (KEY_LIMIT_COLUMN_RE.test(String(err?.message || err))) {
          return json(c, { error: { message: "Database migration 0004 is required before topping up token budgets.", code: "migration_required" } }, 503);
        }
        throw err;
      }
    }
    if (!existing) return json(c, { error: { message: "API key not found", code: "key_not_found" } }, 404);
    if (existing.revoked_at) return json(c, { error: { message: "Revoked keys cannot receive more tokens.", code: "key_revoked" } }, 409);
    const currentBudget = Number(existing.monthly_token_budget || 0);
    if (!(currentBudget > 0)) {
      return json(c, { error: { message: "This key has no monthly token limit (unlimited), so no top-up is needed.", code: "key_unlimited" } }, 409);
    }
    const newBudget = Math.min(currentBudget + amount, 1e12);
    const applied = newBudget - currentBudget;
    let changed;
    if (useSupabase) {
      const rows = await supabaseUpdate(
        c.env,
        "api_keys",
        { id: `eq.${id}`, revoked_at: "is.null", monthly_token_budget: `eq.${currentBudget}` },
        { monthly_token_budget: newBudget }
      );
      changed = Array.isArray(rows) && rows.length > 0;
    } else {
      const result = await c.env.DB.prepare(
        "UPDATE api_keys SET monthly_token_budget=? WHERE id=? AND revoked_at IS NULL AND monthly_token_budget=?"
      ).bind(newBudget, id, currentBudget).run();
      changed = result.meta.changes > 0;
    }
    if (changed) topped = { existing, newBudget, applied };
  }
  if (!topped) {
    return json(c, { error: { message: "The key was changed or revoked while adding tokens. Reload and try again.", code: "budget_conflict" } }, 409);
  }
  const { existing, newBudget, applied } = topped;
  invalidateKeyCacheById(id);
  if (!useSupabase && standbyMirrorConfigured(c.env)) {
    waitUntil(c, mirrorKeyToSupabase(c.env, id, { monthly_token_budget: newBudget }));
  }
  await notifyAdminChanged(c.env);
  const used = existing.usage_period === period ? Number(existing.tokens_used_month || 0) : 0;
  return json(c, {
    success: true,
    id,
    name: existing.name,
    amount_added: applied,
    monthly_token_budget: newBudget,
    tokens_used_month: used,
    remaining: Math.max(0, newBudget - used),
    usage_period: period
  });
});
admin.post("/api/keys/:id/rename", async (c) => {
  const parsedBody = await readJsonLimited(c, 16384);
  if (parsedBody.error) return json(c, { error: { message: "Request body too large", code: "payload_too_large" } }, 413);
  const body = parsedBody.value && typeof parsedBody.value === "object" && !Array.isArray(parsedBody.value) ? parsedBody.value : {};
  const name = String(body.name || "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 80);
  if (!name) return json(c, { error: { message: "Key name is required", code: "invalid_name" } }, 400);
  const id = c.req.param("id");
  const useSupabase = Boolean(supabaseConfig(c.env));
  let changed;
  if (useSupabase) {
    const rows = await supabaseUpdate(c.env, "api_keys", { id: `eq.${id}`, revoked_at: "is.null" }, { name });
    changed = Array.isArray(rows) && rows.length > 0;
  } else {
    const result = await c.env.DB.prepare("UPDATE api_keys SET name=? WHERE id=? AND revoked_at IS NULL").bind(name, id).run();
    changed = result.meta.changes > 0;
  }
  if (!changed) return json(c, { error: { message: "API key not found or already revoked", code: "key_not_found" } }, 404);
  invalidateKeyCacheById(id);
  if (!useSupabase && standbyMirrorConfigured(c.env)) {
    waitUntil(c, mirrorKeyToSupabase(c.env, id, { name }));
  }
  await notifyAdminChanged(c.env);
  return json(c, { success: true, id, name });
});
admin.post("/api/keys/:id/budget", async (c) => {
  const parsedBody = await readJsonLimited(c, 16384);
  if (parsedBody.error) return json(c, { error: { message: "Request body too large", code: "payload_too_large" } }, 413);
  const body = parsedBody.value && typeof parsedBody.value === "object" && !Array.isArray(parsedBody.value) ? parsedBody.value : {};
  const budget = parseLimit(body.monthly_token_budget !== void 0 ? body.monthly_token_budget : body.budget, 1e12);
  if (!budget.ok) return json(c, { error: { message: "Monthly token budget must be a non-negative integer (0 = unlimited)", code: "invalid_budget" } }, 400);
  const id = c.req.param("id");
  const useSupabase = Boolean(supabaseConfig(c.env));
  let existing;
  if (useSupabase) {
    existing = (await supabaseSelect(c.env, "api_keys", {
      select: "id,name,key_prefix,revoked_at,monthly_token_budget,tokens_used_month,usage_period",
      id: `eq.${id}`,
      limit: "1"
    }))?.[0];
  } else {
    try {
      existing = await c.env.DB.prepare(
        "SELECT id, name, key_prefix, revoked_at, monthly_token_budget, tokens_used_month, usage_period FROM api_keys WHERE id=?"
      ).bind(id).first();
    } catch (err) {
      if (KEY_LIMIT_COLUMN_RE.test(String(err?.message || err))) {
        return json(c, { error: { message: "Database migration 0004 is required before setting token budgets.", code: "migration_required" } }, 503);
      }
      throw err;
    }
  }
  if (!existing) return json(c, { error: { message: "API key not found", code: "key_not_found" } }, 404);
  if (existing.revoked_at) return json(c, { error: { message: "Revoked keys cannot be changed.", code: "key_revoked" } }, 409);
  const period = (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
  const used = existing.usage_period === period ? Number(existing.tokens_used_month || 0) : 0;
  let changed;
  if (useSupabase) {
    const rows = await supabaseUpdate(c.env, "api_keys", { id: `eq.${id}`, revoked_at: "is.null" }, { monthly_token_budget: budget.value });
    changed = Array.isArray(rows) && rows.length > 0;
  } else {
    const result = await c.env.DB.prepare("UPDATE api_keys SET monthly_token_budget=? WHERE id=? AND revoked_at IS NULL").bind(budget.value, id).run();
    changed = result.meta.changes > 0;
  }
  if (!changed) return json(c, { error: { message: "Key was revoked before the budget could be applied.", code: "key_revoked" } }, 409);
  invalidateKeyCacheById(id);
  if (!useSupabase && standbyMirrorConfigured(c.env)) {
    waitUntil(c, mirrorKeyToSupabase(c.env, id, { monthly_token_budget: budget.value }));
  }
  await notifyAdminChanged(c.env);
  return json(c, {
    success: true,
    id,
    name: existing.name,
    monthly_token_budget: budget.value,
    tokens_used_month: used,
    remaining: Math.max(0, budget.value - used),
    usage_period: period
  });
});
admin.post("/api/keys/:id/revoke", async (c) => {
  const id = c.req.param("id");
  const useSupabase = Boolean(supabaseConfig(c.env));
  const revokedAt = now();
  let changed;
  if (useSupabase) {
    const rows = await supabaseUpdate(c.env, "api_keys", { id: `eq.${id}`, revoked_at: "is.null" }, { revoked_at: revokedAt });
    changed = Array.isArray(rows) && rows.length > 0;
  } else {
    const result = await c.env.DB.prepare("UPDATE api_keys SET revoked_at=? WHERE id=? AND revoked_at IS NULL").bind(revokedAt, id).run();
    changed = result.meta.changes > 0;
  }
  if (changed) {
    invalidateKeyCacheById(id);
    if (!useSupabase && standbyMirrorConfigured(c.env)) {
      waitUntil(c, mirrorKeyToSupabase(c.env, id, { revoked_at: revokedAt }));
    }
    await notifyAdminChanged(c.env);
  }
  return json(c, { success: changed });
});
admin.delete("/api/keys/:id", async (c) => {
  const id = c.req.param("id");
  const useSupabase = Boolean(supabaseConfig(c.env));
  const existing = useSupabase
    ? (await supabaseSelect(c.env, "api_keys", { select: "id,name,revoked_at", id: `eq.${id}`, limit: "1" }))?.[0]
    : await d1SelectApiKeyRow(c.env.DB, id);
  if (!existing) return json(c, { error: { message: "API key not found", code: "key_not_found" } }, 404);
  if (!existing.revoked_at) {
    return json(c, { error: { message: "Only revoked keys can be deleted. Revoke this key first.", code: "key_not_revoked" } }, 409);
  }
  if (useSupabase) {
    const deletedRows = await supabaseDelete(
      c.env,
      "api_keys",
      { id: `eq.${id}`, revoked_at: "not.is.null" },
      { prefer: "return=representation" }
    );
    if (!Array.isArray(deletedRows) || !deletedRows.length) {
      return json(c, { error: { message: "Only revoked keys can be deleted. Revoke this key first.", code: "key_not_revoked" } }, 409);
    }
    for (const table of ["api_key_rate_windows", "client_stats"]) {
      try {
        await supabaseDelete(c.env, table, { api_key_id: `eq.${id}` });
      } catch (err) {
        console.warn(`Supabase cleanup of ${table} after key delete failed`, err?.message || err);
      }
    }
  } else {
    const result = await c.env.DB.prepare("DELETE FROM api_keys WHERE id=? AND revoked_at IS NOT NULL").bind(id).run();
    if (!(result.meta.changes > 0)) {
      return json(c, { error: { message: "Only revoked keys can be deleted. Revoke this key first.", code: "key_not_revoked" } }, 409);
    }
    for (const table of ["api_key_rate_windows", "client_stats"]) {
      try {
        await c.env.DB.prepare(`DELETE FROM ${table} WHERE api_key_id=?`).bind(id).run();
      } catch (err) {
        if (!/no such table/i.test(String(err?.message || err))) {
          console.warn(`D1 cleanup of ${table} after key delete failed`, err?.message || err);
        }
      }
    }
    if (standbyMirrorConfigured(c.env)) {
      try {
        await addPendingKeyDelete(c.env, id);
      } catch (err) {
        console.warn("Failed queueing key delete for standby mirror", err?.message || err);
      }
    }
  }
  invalidateKeyCacheById(id);
  if (!useSupabase && standbyMirrorConfigured(c.env)) {
    waitUntil(c, runStandbyMirror("Standby key delete mirror failed", async () => {
      await deleteKeyFromSupabaseStandby(c.env, id);
      await removePendingKeyDelete(c.env, id);
    }));
  }
  await notifyAdminChanged(c.env);
  return json(c, { success: true, id, name: existing.name || "" });
});
admin.put("/api/settings", async (c) => {
  const parsedBody = await readJsonLimited(c, 32768);
  if (parsedBody.error) return json(c, { error: "Request body too large" }, 413);
  const body = parsedBody.value || {};
  const base = String(body.base_url || "").trim().replace(/\/+$/, "");
  let model = String(body.default_model || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);
  const providerKeyRaw = typeof body.TOKENROUTER_API_KEY === "string" ? body.TOKENROUTER_API_KEY.trim() : "";
  if (providerKeyRaw && (providerKeyRaw.length > 512 || !/^[\x21-\x7e]+$/.test(providerKeyRaw))) {
    return json(c, { error: "Provider API key must be 1-512 printable ASCII characters without spaces" }, 400);
  }
  const providerKey = providerKeyRaw;
  const parsed = validateBaseUrl(base);
  if (!parsed.ok) return json(c, { error: parsed.error }, 400);
  if (!model) return json(c, { error: "Default model is required" }, 400);
  const allowedModelsProvided = body.allowed_models !== void 0;
  const useSupabase = Boolean(supabaseConfig(c.env));
  let allowedModels;
  if (allowedModelsProvided) {
    allowedModels = normalizeModelList(body.allowed_models);
  } else {
    const existingAllowed = useSupabase
      ? (await supabaseSelect(c.env, "settings", { select: "value", key: "eq.allowed_models", limit: "1" }))?.[0]
      : await c.env.DB.prepare("SELECT value FROM settings WHERE key='allowed_models'").bind().first();
    allowedModels = parseStoredModels(existingAllowed?.value);
  }
  if (allowedModels.length) {
    const resolvedModel = resolveAllowedModel(model, allowedModels);
    if (!resolvedModel) return json(c, { error: "Default model must be included in the allowed models list" }, 400);
    model = resolvedModel;
  }
  const timestamp = now();
  const settingRows = [
    { key: "base_url", value: base, updated_at: timestamp },
    { key: "default_model", value: model, updated_at: timestamp }
  ];
  if (providerKey) settingRows.push({ key: "TOKENROUTER_API_KEY", value: providerKey, updated_at: timestamp });
  if (allowedModelsProvided) settingRows.push({ key: "allowed_models", value: JSON.stringify(allowedModels), updated_at: timestamp });
  if (useSupabase) {
    await supabaseUpsert(c.env, "settings", settingRows, "key");
  } else {
    const upsert = /* @__PURE__ */ __name((key, value) => c.env.DB.prepare(
      "INSERT INTO settings(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at"
    ).bind(key, value, timestamp), "upsert");
    await c.env.DB.batch(settingRows.map((row) => upsert(row.key, row.value)));
    if (standbyMirrorConfigured(c.env)) {
      waitUntil(c, mirrorSettingsToSupabase(c.env, settingRows));
    }
  }
  invalidateSettingsCache();
  await notifyAdminChanged(c.env);
  return json(c, { success: true, provider_key_updated: Boolean(providerKey), allowed_models: allowedModelsProvided ? allowedModels : null });
});
admin.get("/api/logs", async (c) => {
  if (supabaseConfig(c.env)) {
    try {
      const [rows, keyRows] = await Promise.all([
        supabaseSelect(c.env, "request_logs", {
          select: "id,api_key_id,model,method,path,status,duration_ms,prompt_tokens,completion_tokens,total_tokens,ip,created_at,error_message,error_code,error_type,client_name,user_agent",
          order: "created_at.desc",
          limit: "100"
        }),
        supabaseSelect(c.env, "api_keys", { select: "id,name" })
      ]);
      const keyNames = keyNameMap(keyRows);
      return json(c, (Array.isArray(rows) ? rows : []).map((row) => decorateLogRow(row, keyNames)));
    } catch (err) {
      console.error("Failed loading logs from Supabase", err);
      return json(c, {
        error: {
          message: "Analytics database (Supabase) is unavailable. Check the Worker's Supabase secrets.",
          type: "server_error",
          code: "supabase_unavailable"
        }
      }, 503);
    }
  }
  const baseCols = `id, api_key_id, model, method, path, status, duration_ms, prompt_tokens, completion_tokens, total_tokens, ip, created_at`;
  const full = `SELECT ${baseCols}, error_message, error_code, error_type, client_name, user_agent FROM request_logs ORDER BY created_at DESC LIMIT 100`;
  const diagnostics = `SELECT ${baseCols}, error_message, error_code, error_type, NULL AS client_name, NULL AS user_agent FROM request_logs ORDER BY created_at DESC LIMIT 100`;
  const legacy = `SELECT ${baseCols}, NULL AS error_message, NULL AS error_code, NULL AS error_type, NULL AS client_name, NULL AS user_agent FROM request_logs ORDER BY created_at DESC LIMIT 100`;
  let mode = !schemaSupported("logDiagnostics") ? "legacy" : schemaSupported("logClient") ? "full" : "diagnostics";
  let rows = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const sql = mode === "full" ? full : mode === "diagnostics" ? diagnostics : legacy;
      rows = await c.env.DB.prepare(sql).all();
      break;
    } catch (err) {
      const message = String(err?.message || err);
      if (mode === "full" && LOG_CLIENT_COLUMN_RE.test(message)) {
        markSchemaMissing("logClient");
        mode = "diagnostics";
        continue;
      }
      if (mode !== "legacy" && LOG_DIAGNOSTIC_COLUMN_RE.test(message)) {
        markSchemaMissing("logDiagnostics");
        mode = "legacy";
        continue;
      }
      throw err;
    }
  }
  let keyNames = /* @__PURE__ */ new Map();
  try {
    const keyResult = await c.env.DB.prepare("SELECT id, name FROM api_keys").all();
    keyNames = keyNameMap(keyResult.results);
  } catch (err) {
    console.error("Failed loading key names for logs", err);
  }
  return json(c, (rows?.results || []).map((row) => decorateLogRow(row, keyNames)));
});
app.route("/admin", admin);
var PUBLIC_API_INDEX = Object.freeze({
  object: "api",
  service: "llm-cloudflare-gateway",
  api_version: "v1",
  name: "LLM Gateway",
  description: "OpenAI-compatible LLM gateway on Cloudflare Workers with streaming, per-key rate limits and budgets, and per-key usage visibility.",
  authentication: {
    type: "http",
    scheme: "bearer",
    header: "Authorization",
    key_prefix: "sk-ozollm-",
    note: "Send a client API key as Authorization: Bearer sk-ozollm-... (or x-api-key for Anthropic clients) on every authenticated /v1/* request."
  },
  endpoints: [
    { method: "GET", path: "/v1", auth_required: false, description: "This API index.", docs: "/docs#endpoints" },
    { method: "POST", path: "/v1/chat/completions", auth_required: true, description: 'Create an OpenAI-compatible chat completion. Set "stream": true for Server-Sent Events.', docs: "/docs#chat" },
    { method: "POST", path: "/v1/messages", auth_required: true, description: "Anthropic Messages-compatible endpoint for Claude Code CLI and Anthropic SDKs. Supports streaming and tool use; translated to Chat Completions upstream.", docs: "/docs#messages" },
    { method: "POST", path: "/v1/messages/count_tokens", auth_required: true, description: "Estimate input tokens for an Anthropic Messages request.", docs: "/docs#messages" },
    { method: "GET", path: "/v1/models", auth_required: true, description: "List configured model IDs.", docs: "/docs#models" },
    { method: "GET", path: "/v1/models/user", auth_required: true, description: "Compatibility alias for GET /v1/models.", docs: "/docs#models" },
    { method: "GET", path: "/v1/usage", auth_required: true, description: "Usage totals and the newest 50 requests for the authenticated key.", docs: "/docs#usage" },
    { method: "POST", path: "/v1/tools/fetch", auth_required: true, description: "Fetch a public web page, text, or JSON URL and return its readable text, plus image URLs found on HTML pages (private/internal hosts blocked).", docs: "/docs#tools-fetch" },
    { method: "GET", path: "/health", auth_required: false, description: "Gateway health check.", docs: "/docs#health" },
    { method: "GET", path: "/status", auth_required: false, description: "Public gateway and provider status hint.", docs: "/docs#health" }
  ],
  links: {
    home: "/",
    docs: "/docs",
    check_key: "/checkkey",
    chat: "/chat",
    admin: "/admin",
    health: "/health",
    status: "/status"
  }
});
app.get("/", (c) => serveVersionedHtml(c, landingHtml, PAGE_CACHE_PUBLIC));
app.get("/docs.css", async (c) => {
  const version = await docsAssetVersion();
  const cache = c.req.query("v") === version ? DOCS_ASSET_CACHE_IMMUTABLE : DOCS_ASSET_CACHE_SHORT;
  return serveTextAsset(c, docsCss, "text/css; charset=UTF-8", cache);
});
app.get("/docs.client.js", async (c) => {
  const version = await docsAssetVersion();
  const cache = c.req.query("v") === version ? DOCS_ASSET_CACHE_IMMUTABLE : DOCS_ASSET_CACHE_SHORT;
  return serveTextAsset(c, docsClientJs, "text/javascript; charset=UTF-8", cache);
});
async function serveBinaryAsset(c, asset, contentType, cacheControl) {
  const etag = await asset.etag;
  const headers = { "Content-Type": contentType, "ETag": etag, "Cache-Control": cacheControl };
  if (etagMatches(c.req.header("If-None-Match"), etag)) return new Response(null, { status: 304, headers });
  return new Response(asset.bytes, { status: 200, headers });
}
__name(serveBinaryAsset, "serveBinaryAsset");
app.get("/fonts.css", async (c) => {
  const version = await staticAssetVersion();
  const cache = c.req.query("v") === version ? DOCS_ASSET_CACHE_IMMUTABLE : DOCS_ASSET_CACHE_SHORT;
  return servePreparedText(c, await fontsCssAsset(), "text/css; charset=UTF-8", cache);
});
app.get("/fonts/*", async (c) => {
  const asset = FONT_ASSETS[c.req.path.slice("/fonts/".length)];
  if (!asset) return c.notFound();
  const version = await staticAssetVersion();
  const cache = c.req.query("v") === version ? DOCS_ASSET_CACHE_IMMUTABLE : DOCS_ASSET_CACHE_SHORT;
  return serveBinaryAsset(c, asset, "font/woff2", cache);
});
app.get("/assets/*", async (c) => {
  const route = SITE_TEXT_ROUTES[c.req.path];
  if (!route) return c.notFound();
  const version = await staticAssetVersion();
  const cache = c.req.query("v") === version ? DOCS_ASSET_CACHE_IMMUTABLE : DOCS_ASSET_CACHE_SHORT;
  return serveTextAsset(c, route[0], route[1], cache);
});
app.get("/icons/*", async (c) => {
  const asset = ICON_ASSETS[c.req.path.slice("/icons/".length)];
  if (!asset) return c.notFound();
  const version = await staticAssetVersion();
  const cache = c.req.query("v") === version ? DOCS_ASSET_CACHE_IMMUTABLE : DOCS_ASSET_CACHE_SHORT;
  return serveBinaryAsset(c, asset, "image/png", cache);
});
app.get("/manifest.webmanifest", async (c) => servePreparedText(c, await manifestAsset(), "application/manifest+json; charset=UTF-8", DOCS_ASSET_CACHE_SHORT));
app.get("/sw.js", (c) => serveTextAsset(c, swJs, "text/javascript; charset=UTF-8", "no-cache"));
app.get("/docs", async (c) => {
  return servePreparedText(c, await docsPageAsset(), "text/html; charset=UTF-8", PAGE_CACHE_PUBLIC);
});
app.get("/checkkey", (c) => serveVersionedHtml(c, checkkeyHtml, PAGE_CACHE_PRIVATE));
app.get("/chat", (c) => serveVersionedHtml(c, chatHtml, PAGE_CACHE_PRIVATE));
app.get("/family", (c) => serveVersionedHtml(c, familyHtml, PAGE_CACHE_PUBLIC));
app.get("/family/", (c) => serveVersionedHtml(c, familyHtml, PAGE_CACHE_PUBLIC));
app.get("/health", (c) => json(c, { ok: true, service: "llm-cloudflare-gateway", time: now(), database: databaseStatus(c.env) }));
app.get("/og.png", (c) => {
  return new Response(ogPng, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400", "Access-Control-Allow-Origin": "*" } });
});
app.get("/coffee-qr.png", (c) => {
  return new Response(coffeeQrPng, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400", "Access-Control-Allow-Origin": "*" } });
});
function statusProviderFromLatest(latest) {
  if (!latest) return { status: "unknown", hint: "No requests have been logged yet." };
  const lastStatus = Number(latest.status || 0);
  const failed = lastStatus >= 400;
  return {
    status: failed ? "degraded" : "ok",
    last_request_status: lastStatus,
    last_request_at: latest.created_at,
    hint: failed ? upstreamErrorHint(lastStatus, latest.error_code, "") : "The most recent request succeeded."
  };
}
__name(statusProviderFromLatest, "statusProviderFromLatest");
async function getPublicStatus(env) {
  syncCacheScope(env);
  const nowMs = Date.now();
  if (statusCache && statusCache.expiresAt > nowMs) return statusCache.provider;
  if (statusPending) return statusPending;
  const ttlMs = cacheTtlMs(env, "STATUS_CACHE_TTL_MS", DEFAULT_STATUS_CACHE_TTL_MS);
  const generation = statusCacheGeneration;
  const pending = (async () => {
    let provider;
    try {
      const latest = await loadLatestRequestStatus(env);
      provider = statusProviderFromLatest(latest);
    } catch (err) {
      console.error("Public status check failed", err);
      if (isD1ReadLimitError(err)) {
        provider = { status: "degraded", hint: "Cloudflare D1 daily row limit reached. Database-backed status checks resume after the quota resets at 00:00 UTC." };
      } else if (supabaseConfig(env)) {
        provider = { status: "unknown", hint: "Supabase analytics database is temporarily unavailable." };
      } else {
        provider = { status: "unknown", hint: "Gateway provider status is temporarily unavailable." };
      }
    }
    if (generation === statusCacheGeneration) {
      statusCache = ttlMs > 0 ? { provider, expiresAt: Date.now() + ttlMs } : null;
    }
    return provider;
  })();
  statusPending = pending;
  try {
    return await pending;
  } finally {
    if (statusPending === pending) statusPending = null;
  }
}
__name(getPublicStatus, "getPublicStatus");
app.get("/status", async (c) => {
  c.header("Cache-Control", "no-store");
  const provider = await getPublicStatus(c.env);
  return json(c, { ok: true, service: "llm-cloudflare-gateway", time: now(), provider });
});
var listModels = /* @__PURE__ */ __name(async (c) => {
  const auth = await authenticate(c);
  if (!auth.ok) return json(c, { error: { message: auth.error, type: "authentication_error", hint: "Ask the gateway operator for a valid client API key and send it as Authorization: Bearer sk-ozollm-... on every /v1/* request." } }, 401);
  const defaultModel = auth.settings.default_model || c.env.DEFAULT_MODEL || DEFAULT_MODEL_FALLBACK;
  const allowedModels = parseStoredModels(auth.settings.allowed_models);
  const models = allowedModels.length ? allowedModels : [defaultModel];
  return json(c, { object: "list", data: models.map((id) => ({ id, object: "model", owned_by: "provider" })) });
}, "listModels");
app.get("/v1", (c) => {
  const accept = (c.req.header("Accept") || "").toLowerCase();
  const fetchMode = (c.req.header("Sec-Fetch-Mode") || "").toLowerCase();
  const fetchDest = (c.req.header("Sec-Fetch-Dest") || "").toLowerCase();
  const browserNavigation = fetchMode === "navigate" || fetchDest === "document" || accept.includes("text/html");
  if (browserNavigation) {
    c.header("Cache-Control", "no-store");
    return c.redirect(new URL("/", c.req.url).toString(), 302);
  }
  return json(c, PUBLIC_API_INDEX);
});
app.get("/v1/models", listModels);
app.get("/v1/models/user", listModels);
app.get("/v1/usage", async (c) => {
  const auth = await authenticate(c);
  if (!auth.ok) return json(c, { error: { message: auth.error, type: "authentication_error", hint: "Ask the gateway operator for a valid client API key and send it as Authorization: Bearer sk-ozollm-... on every /v1/* request." } }, 401);
  syncCacheScope(c.env);
  const keyId = auth.keyId;
  const usageCacheKey = String(keyId);
  let totalsRow;
  let recentRows;
  const cachedUsage = usageCache.get(usageCacheKey);
  if (cachedUsage && cachedUsage.expiresAt > Date.now()) {
    totalsRow = cachedUsage.totals;
    recentRows = cachedUsage.recent;
  } else if (supabaseConfig(c.env)) {
    try {
      const usageData = await supabaseRpc(c.env, "gateway_key_usage", { p_key_id: keyId });
      totalsRow = usageData && usageData.totals && typeof usageData.totals === "object" ? usageData.totals : {};
      recentRows = Array.isArray(usageData?.requests) ? usageData.requests : [];
      if (usageCache.size > 1e3) usageCache.clear();
      usageCache.set(usageCacheKey, { totals: totalsRow, recent: recentRows, expiresAt: Date.now() + USAGE_CACHE_TTL_MS });
    } catch (err) {
      console.error("Failed loading key usage from Supabase", err);
      return json(c, { error: { message: "Usage is temporarily unavailable", type: "server_error", code: "usage_unavailable", hint: "The Supabase analytics database is unavailable. Retry shortly." } }, 503);
    }
  } else {
    try {
      const results = await c.env.DB.batch([
        c.env.DB.prepare(`SELECT COUNT(*) requests, COALESCE(SUM(CASE WHEN status >= 400 THEN 1 ELSE 0 END),0) errors, COALESCE(SUM(total_tokens),0) tokens, COALESCE(SUM(prompt_tokens),0) prompt_tokens, COALESCE(SUM(completion_tokens),0) completion_tokens, COALESCE(AVG(duration_ms),0) avg_duration_ms FROM request_logs WHERE api_key_id = ?`).bind(keyId),
        c.env.DB.prepare(`SELECT id, model, method, path, status, duration_ms, prompt_tokens, completion_tokens, total_tokens, created_at FROM request_logs WHERE api_key_id = ? ORDER BY created_at DESC LIMIT 50`).bind(keyId)
      ]);
      totalsRow = results[0].results?.[0] || {};
      recentRows = results[1].results || [];
      if (usageCache.size > 1e3) usageCache.clear();
      usageCache.set(usageCacheKey, { totals: totalsRow, recent: recentRows, expiresAt: Date.now() + USAGE_CACHE_TTL_MS });
    } catch (err) {
      console.error("Failed loading key usage", err);
      return json(c, { error: { message: "Usage is temporarily unavailable", type: "server_error", code: "usage_unavailable", hint: "Retry shortly; if it persists, ask the gateway operator to verify the gateway database." } }, 503);
    }
  }
  const requests = Number(totalsRow.requests || 0);
  const errors = Number(totalsRow.errors || 0);
  const key = auth.key || {};
  const period = (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
  return json(c, {
    object: "usage",
    key: {
      name: key.name || null,
      prefix: key.key_prefix || null,
      rate_limit_rpm: Number(key.rate_limit_rpm || 0),
      monthly_token_budget: Number(key.monthly_token_budget || 0),
      tokens_used_month: key.usage_period === period ? Number(key.tokens_used_month || 0) : 0
    },
    totals: {
      requests,
      errors,
      success_rate: requests ? Math.round((requests - errors) / requests * 1e3) / 10 : 0,
      error_rate: requests ? Math.round(errors / requests * 1e3) / 10 : 0,
      tokens: Number(totalsRow.tokens || 0),
      prompt_tokens: Number(totalsRow.prompt_tokens || 0),
      completion_tokens: Number(totalsRow.completion_tokens || 0),
      avg_duration_ms: Math.round(Number(totalsRow.avg_duration_ms || 0))
    },
    requests: recentRows.map((row) => ({
      id: row.id,
      model: row.model || null,
      method: row.method,
      path: row.path,
      status: Number(row.status || 0),
      duration_ms: Number(row.duration_ms || 0),
      prompt_tokens: Number(row.prompt_tokens || 0),
      completion_tokens: Number(row.completion_tokens || 0),
      total_tokens: Number(row.total_tokens || 0),
      created_at: row.created_at
    }))
  });
});
var FETCH_TOOL_MAX_URL_CHARS = 2048;
var FETCH_TOOL_MAX_REDIRECTS = 4;
var FETCH_TOOL_TIMEOUT_MS = 12e3;
var FETCH_TOOL_MAX_BYTES = 400 * 1024;
var FETCH_TOOL_MAX_CHARS = 16e3;
var FETCH_TOOL_DEFAULT_CHARS = 12e3;
var FETCH_TOOL_BODY_BYTES = 8192;
var FETCH_TOOL_REDIRECT_STATUSES = /* @__PURE__ */ new Set([301, 302, 303, 307, 308]);
function isBlockedFetchHost(hostname) {
  let host = String(hostname || "").trim().toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (host.startsWith("[") && host.endsWith("]")) host = host.slice(1, -1);
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".localdomain") || host.endsWith(".internal") || host.endsWith(".home.arpa") || host.endsWith(".lan") || host.endsWith(".intranet") || host.endsWith(".corp") || host.endsWith(".private")) return true;
  if (host === "metadata" || host === "metadata.google.internal" || host === "instance-data") return true;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    const p = host.split(".").map(Number);
    if (p.some((n) => n > 255)) return true;
    const [a, b, c] = p;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 198 && (b === 18 || b === 19 || b === 51 && c === 100)) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    if (a >= 224) return true;
    return false;
  }
  if (host.includes(":")) {
    if (host === "::" || host === "::1") return true;
    if (/^f[cd][0-9a-f]{0,2}:/i.test(host)) return true;
    if (/^fe[89ab][0-9a-f]{0,2}:/i.test(host)) return true;
    if (/^ff[0-9a-f]{0,2}:/i.test(host)) return true;
    if (host.startsWith("::ffff:")) return true;
    if (/^64:ff9b:/i.test(host) || /^2001:db8:/i.test(host) || /^100::/i.test(host)) return true;
    return false;
  }
  return false;
}
__name(isBlockedFetchHost, "isBlockedFetchHost");
function validateFetchToolUrl(raw2, base) {
  const text = String(raw2 ?? "").trim();
  if (!text || text.length > FETCH_TOOL_MAX_URL_CHARS) return { ok: false, code: "invalid_url", message: `url must be a non-empty string of at most ${FETCH_TOOL_MAX_URL_CHARS} characters` };
  let url;
  try {
    url = base ? new URL(text, base) : new URL(text);
  } catch {
    return { ok: false, code: "invalid_url", message: "url is not a valid absolute URL" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false, code: "url_not_allowed", message: "Only http:// and https:// URLs can be fetched" };
  if (url.username || url.password) return { ok: false, code: "url_not_allowed", message: "URLs with embedded credentials are not allowed" };
  if (isBlockedFetchHost(url.hostname)) return { ok: false, code: "url_not_allowed", message: "Private, loopback, link-local, and internal hosts are blocked" };
  url.hash = "";
  return { ok: true, url };
}
__name(validateFetchToolUrl, "validateFetchToolUrl");
function fetchToolEntity(code) {
  if (!Number.isFinite(code) || code <= 0 || code > 1114111 || code >= 55296 && code <= 57343) return "";
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}
__name(fetchToolEntity, "fetchToolEntity");
function decodeFetchEntities(text) {
  return String(text || "").replace(/&#x([0-9a-f]{1,6});/gi, (_, hex2) => fetchToolEntity(parseInt(hex2, 16))).replace(/&#(\d{1,7});/g, (_, dec) => fetchToolEntity(parseInt(dec, 10))).replace(/&nbsp;/gi, " ").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&amp;/gi, "&");
}
__name(decodeFetchEntities, "decodeFetchEntities");
function htmlToFetchText(html) {
  const src = String(html || "");
  let title = "";
  const titleMatch = src.match(/<title[^>]*>([\s\S]*?)<\/title\s*>/i);
  if (titleMatch) title = decodeFetchEntities(titleMatch[1].replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 200);
  let text = src.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|template|svg|canvas|iframe|object|embed|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ").replace(/<(br|hr)\b[^>]*>/gi, "\n").replace(/<\/(p|div|section|article|header|footer|main|aside|nav|h[1-6]|li|ul|ol|tr|table|blockquote|pre|dl|dt|dd|figure|figcaption|form)\s*>/gi, "\n").replace(/<\/(td|th)\s*>/gi, "  ").replace(/<li\b[^>]*>/gi, "- ").replace(/<[^>]+>/g, " ");
  text = decodeFetchEntities(text);
  text = text.split("\n").map((line) => line.replace(/[ \t\f\v\u00a0]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { title, text };
}
__name(htmlToFetchText, "htmlToFetchText");
var FETCH_TOOL_MAX_IMAGES = 10;
function fetchHtmlAttr(tag, name) {
  const re = new RegExp("(?:^|\\s)" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'=<>`]+))", "i");
  const m = String(tag || "").match(re);
  if (!m) return "";
  return m[1] !== void 0 ? m[1] : m[2] !== void 0 ? m[2] : m[3] || "";
}
__name(fetchHtmlAttr, "fetchHtmlAttr");
function extractFetchImages(html, pageUrl) {
  const src = String(html || "");
  let base = null;
  try {
    base = new URL(pageUrl);
  } catch {
    return [];
  }
  const out = [];
  const byUrl = /* @__PURE__ */ new Map();
  const add = (raw, alt) => {
    const text = decodeFetchEntities(String(raw || "").trim());
    if (!text || /^data:/i.test(text)) return;
    let u;
    try {
      u = new URL(text, base);
    } catch {
      return;
    }
    if (u.protocol !== "http:" && u.protocol !== "https:") return;
    if (isBlockedFetchHost(u.hostname)) return;
    u.hash = "";
    const cleanAlt = decodeFetchEntities(String(alt || "")).replace(/\s+/g, " ").trim().slice(0, 160);
    const existing = byUrl.get(u.href);
    if (existing) {
      if (!existing.alt && cleanAlt) existing.alt = cleanAlt;
      return;
    }
    if (out.length >= FETCH_TOOL_MAX_IMAGES) return;
    const item = { url: u.href, alt: cleanAlt };
    byUrl.set(u.href, item);
    out.push(item);
  };
  const previews = [];
  let previewAlt = "";
  const metaRe = /<meta\b[^>]*>/gi;
  let m;
  while ((m = metaRe.exec(src)) !== null) {
    const tag = m[0];
    const key = (fetchHtmlAttr(tag, "property") || fetchHtmlAttr(tag, "name")).toLowerCase();
    if (key === "og:image:alt" || key === "twitter:image:alt") {
      const v = fetchHtmlAttr(tag, "content");
      if (v && !previewAlt) previewAlt = v;
      continue;
    }
    if (key === "og:image" || key === "og:image:secure_url" || key === "twitter:image" || key === "twitter:image:src") previews.push(fetchHtmlAttr(tag, "content"));
  }
  previews.forEach((url) => add(url, previewAlt));
  const imgRe = /<img\b[^>]*>/gi;
  while ((m = imgRe.exec(src)) !== null) {
    const tag = m[0];
    const w = parseInt(fetchHtmlAttr(tag, "width"), 10);
    const h = parseInt(fetchHtmlAttr(tag, "height"), 10);
    if ((Number.isFinite(w) && w > 0 && w < 64) || (Number.isFinite(h) && h > 0 && h < 64)) continue;
    let srcVal = fetchHtmlAttr(tag, "src");
    if (!srcVal || /^data:/i.test(srcVal)) srcVal = fetchHtmlAttr(tag, "data-src") || fetchHtmlAttr(tag, "data-lazy-src") || fetchHtmlAttr(tag, "data-original") || "";
    if (!srcVal) {
      const set = fetchHtmlAttr(tag, "srcset") || fetchHtmlAttr(tag, "data-srcset");
      if (set) {
        const parts = set.split(",").map((x) => x.trim()).filter(Boolean);
        if (parts.length) srcVal = parts[parts.length - 1].split(/\s+/)[0] || "";
      }
    }
    if (srcVal && !/(?:^|[/_-])(?:wordmark|sprite|favicon|spacer|pixel|blank)(?:[/_.-]|$)/i.test(srcVal)) add(srcVal, fetchHtmlAttr(tag, "alt") || fetchHtmlAttr(tag, "title"));
  }
  return out;
}
__name(extractFetchImages, "extractFetchImages");
async function readFetchToolBytes(response, maxBytes) {
  if (!response.body) return { text: "", truncated: false, bytes: 0 };
  const declared = Number(response.headers.get("content-length"));
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  let truncated = Number.isFinite(declared) && declared > maxBytes;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const remaining = maxBytes - total;
      if (value.byteLength > remaining) {
        if (remaining > 0) {
          chunks.push(value.subarray(0, remaining));
          total += remaining;
        }
        truncated = true;
        await reader.cancel().catch(() => {
        });
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }
  } catch (err) {
    await reader.cancel().catch(() => {
    });
    throw err;
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder("utf-8").decode(merged), truncated, bytes: total };
}
__name(readFetchToolBytes, "readFetchToolBytes");
function fetchToolContentKind(contentType) {
  const ct = String(contentType || "").split(";")[0].trim().toLowerCase();
  if (!ct) return "text";
  if (ct === "text/html" || ct === "application/xhtml+xml") return "html";
  if (ct === "application/json" || ct.endsWith("+json")) return "json";
  if (ct.startsWith("text/")) return "text";
  if (ct === "application/xml" || ct.endsWith("+xml") || ct === "application/markdown") return "text";
  return "";
}
__name(fetchToolContentKind, "fetchToolContentKind");
async function fetchPublicPageTool(rawUrl, maxChars) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TOOL_TIMEOUT_MS);
  const timeoutError = /* @__PURE__ */ __name(() => ({
    ok: false,
    status: 504,
    error: { message: `Page fetch timed out after ${FETCH_TOOL_TIMEOUT_MS / 1e3}s`, type: "upstream_error", code: "fetch_timeout", hint: "The site took too long to respond. Try again or use a different URL." }
  }), "timeoutError");
  try {
    let current = rawUrl;
    let res = null;
    for (let hop = 0; hop <= FETCH_TOOL_MAX_REDIRECTS; hop++) {
      try {
        res = await fetch(current.href, {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "Accept": "text/html, application/xhtml+xml, application/json;q=0.9, text/plain;q=0.9, text/markdown;q=0.8, */*;q=0.1",
            "User-Agent": "LLM-Gateway-ChatAgent/1.0"
          }
        });
      } catch (err) {
        const aborted = controller.signal.aborted || err?.name === "AbortError";
        if (aborted) return timeoutError();
        return { ok: false, status: 502, error: { message: "Could not reach that URL", type: "upstream_error", code: "fetch_failed", hint: "Check the URL and that the site is publicly reachable, then retry." } };
      }
      if (!FETCH_TOOL_REDIRECT_STATUSES.has(res.status)) break;
      const location = res.headers.get("location");
      try {
        await res.body?.cancel();
      } catch {
      }
      if (hop >= FETCH_TOOL_MAX_REDIRECTS) return { ok: false, status: 502, error: { message: `Too many redirects (more than ${FETCH_TOOL_MAX_REDIRECTS})`, type: "upstream_error", code: "too_many_redirects", hint: "Use the final URL directly." } };
      if (!location) return { ok: false, status: 502, error: { message: "The site returned a redirect without a Location header", type: "upstream_error", code: "fetch_failed", hint: "Use the final URL directly." } };
      const next = validateFetchToolUrl(location, current);
      if (!next.ok) return { ok: false, status: 400, error: { message: "Redirect target blocked: " + next.message, type: "invalid_request_error", code: "url_not_allowed", hint: "The page redirected to a private or unsupported address, so it was not fetched." } };
      current = next.url;
      res = null;
    }
    if (!res) return { ok: false, status: 502, error: { message: "Too many redirects", type: "upstream_error", code: "too_many_redirects", hint: "Use the final URL directly." } };
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok) {
      try {
        await res.body?.cancel();
      } catch {
      }
      return { ok: false, status: 502, error: { message: `The site returned HTTP ${res.status}${res.statusText ? " " + res.statusText : ""}`, type: "upstream_error", code: "fetch_failed", hint: "Check the URL \u2014 the page could not be loaded." } };
    }
    const kind = fetchToolContentKind(contentType);
    if (!kind) {
      try {
        await res.body?.cancel();
      } catch {
      }
      return { ok: false, status: 400, error: { message: `Unsupported content type: ${contentType.split(";")[0].trim().slice(0, 80) || "unknown"}`, type: "invalid_request_error", code: "unsupported_content_type", hint: "Only HTML, plain text, Markdown, JSON, and XML pages can be read." } };
    }
    let body;
    try {
      body = await readFetchToolBytes(res, FETCH_TOOL_MAX_BYTES);
    } catch (err) {
      const aborted = controller.signal.aborted || err?.name === "AbortError";
      if (aborted) return timeoutError();
      return { ok: false, status: 502, error: { message: "The page response was interrupted before it finished", type: "upstream_error", code: "fetch_failed", hint: "Retry, or try a different URL." } };
    }
    let title = "";
    let text = body.text;
    let images = [];
    if (kind === "html") {
      const parsed = htmlToFetchText(body.text);
      title = parsed.title;
      text = parsed.text;
      images = extractFetchImages(body.text, current.href);
    } else if (kind === "json") {
      text = text.trim();
    }
    const truncated = body.truncated || text.length > maxChars;
    if (text.length > maxChars) text = text.slice(0, maxChars);
    const data = { object: "tool.fetch", url: current.href, status: res.status, content_type: contentType.split(";")[0].trim() || "text/plain", title: title || null, text, chars: text.length, truncated, bytes_read: body.bytes };
    if (images.length) data.images = images;
    return { ok: true, data };
  } finally {
    clearTimeout(timer);
  }
}
__name(fetchPublicPageTool, "fetchPublicPageTool");
app.post("/v1/tools/fetch", async (c) => {
  c.header("Cache-Control", "no-store");
  const auth = await authenticate(c);
  if (!auth.ok) return json(c, { error: { message: auth.error, type: "authentication_error", hint: "Ask the gateway operator for a valid client API key and send it as Authorization: Bearer sk-ozollm-... on every /v1/* request." } }, 401);
  const rateLimitResponse = await checkRateLimit(c, auth.keyId, auth.key);
  if (rateLimitResponse) return rateLimitResponse;
  const parsedBody = await readJsonLimited(c, FETCH_TOOL_BODY_BYTES);
  if (parsedBody.error) return json(c, { error: { message: `Request body too large (max ${FETCH_TOOL_BODY_BYTES} bytes)`, type: "invalid_request_error", code: "payload_too_large", hint: "Send only a url and optional max_chars." } }, 413);
  const body = parsedBody.value;
  if (!body || typeof body !== "object" || Array.isArray(body)) return json(c, { error: { message: "A JSON body with a url field is required", type: "invalid_request_error", code: "invalid_request", hint: 'Send a JSON object like {"url":"https://example.com"}.' } }, 400);
  const urlCheck = validateFetchToolUrl(body.url);
  if (!urlCheck.ok) return json(c, { error: { message: urlCheck.message, type: "invalid_request_error", code: urlCheck.code, hint: "Use a public http:// or https:// URL. Loopback, private-network, link-local, and internal hostnames are blocked." } }, 400);
  let maxChars = Number(body.max_chars);
  if (!Number.isFinite(maxChars) || maxChars <= 0) maxChars = FETCH_TOOL_DEFAULT_CHARS;
  maxChars = Math.min(FETCH_TOOL_MAX_CHARS, Math.max(500, Math.trunc(maxChars)));
  const result = await fetchPublicPageTool(urlCheck.url, maxChars);
  if (!result.ok) return json(c, { error: result.error }, result.status);
  return json(c, result.data);
});
/* Retry transient upstream failures (rate limits, gateway hiccups) before
   surfacing them to the client. Only retries before any response bytes are
   sent, so streaming and non-streaming requests both stay consistent. */
const UPSTREAM_RETRY_STATUSES = /* @__PURE__ */ new Set([429, 502, 503, 504]);
const UPSTREAM_RETRY_MAX = 2;
const UPSTREAM_RETRY_AFTER_MAX_S = 5;
function upstreamRetryDelayMs(status, retryAfterHeader, attempt) {
  if (!UPSTREAM_RETRY_STATUSES.has(Number(status))) return -1;
  if (attempt >= UPSTREAM_RETRY_MAX) return -1;
  const trimmed = String(retryAfterHeader || "").trim();
  if (/^\d+$/.test(trimmed)) {
    const seconds = Number(trimmed);
    if (seconds > UPSTREAM_RETRY_AFTER_MAX_S) return -1;
    return Math.max(250, seconds * 1e3);
  }
  return (attempt === 0 ? 600 : 1500) + Math.floor(Math.random() * 120);
}
__name(upstreamRetryDelayMs, "upstreamRetryDelayMs");
function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
__name(sleepMs, "sleepMs");
async function fetchUpstreamWithRetry(url, init, controls) {
  let attempt = 0;
  for (; ; ) {
    controls.arm();
    let res;
    try {
      res = await fetch(url, init);
    } catch (err) {
      if (!controls.timedOut() && err?.name !== "AbortError" && attempt < UPSTREAM_RETRY_MAX) {
        controls.clear();
        await sleepMs((attempt === 0 ? 600 : 1500) + Math.floor(Math.random() * 120));
        attempt++;
        continue;
      }
      throw err;
    }
    if (res.ok) return res;
    const delay = upstreamRetryDelayMs(res.status, res.headers.get("retry-after"), attempt);
    if (delay < 0) return res;
    controls.clear();
    try {
      await res.body?.cancel();
    } catch {
    }
    await sleepMs(delay);
    attempt++;
  }
}
__name(fetchUpstreamWithRetry, "fetchUpstreamWithRetry");
app.post("/v1/chat/completions", async (c) => {
  const started = Date.now();
  const ip = getClientIp(c);
  const auth = await authenticate(c);
  if (!auth.ok) return json(c, { error: { message: auth.error, type: "authentication_error", hint: "Ask the gateway operator for a valid client API key and send it as Authorization: Bearer sk-ozollm-... on every /v1/* request." } }, 401);
  const settings = auth.settings;
  const providerApiKey = validProviderKey(settings.TOKENROUTER_API_KEY) || validProviderKey(c.env.PROVIDER_API_KEY) || validProviderKey(c.env.TOKENROUTER_API_KEY);
  if (!providerApiKey) return json(c, { error: { message: "TOKENROUTER_API_KEY is not configured in Admin Provider settings or PROVIDER_API_KEY environment secret", type: "configuration_error", code: "provider_key_not_configured", hint: "The gateway operator needs to configure the provider API key in Admin Provider settings or as the PROVIDER_API_KEY Worker secret." } }, 503);
  const budgetResponse = budgetExceededResponse(c, auth.key);
  if (budgetResponse) return budgetResponse;
  const rateLimitResponse = await checkRateLimit(c, auth.keyId, auth.key);
  if (rateLimitResponse) return rateLimitResponse;
  const maxBytes = maxBodyBytes(c.env);
  const parsedBody = await readJsonLimited(c, maxBytes);
  if (parsedBody.error) return json(c, { error: { message: `Request body too large (max ${maxBytes} bytes)`, type: "invalid_request_error", code: "payload_too_large", hint: "Shorten the conversation or reduce attachments and try again." } }, 413);
  const body = parsedBody.value;
  if (!body || typeof body !== "object" || !Array.isArray(body.messages)) return json(c, { error: { message: "A valid JSON body with messages[] is required", type: "invalid_request_error", code: "invalid_request", hint: 'Send a JSON object with a messages array, for example {"messages":[{"role":"user","content":"Hello"}]}.' } }, 400);
  if (body.model != null && typeof body.model !== "string") return json(c, { error: { message: "model must be a string", type: "invalid_request_error", code: "invalid_model", hint: "Set model to a model ID from GET /v1/models, or omit it to use the gateway default." } }, 400);
  if (typeof body.model === "string" && (body.model.length > 200 || /[\u0000-\u001f\u007f]/.test(body.model))) {
    return json(c, { error: { message: "model must be at most 200 characters and contain no control characters", type: "invalid_request_error", code: "invalid_model", hint: "Set model to a model ID from GET /v1/models, or omit it to use the gateway default." } }, 400);
  }
  const stream = body.stream === true;
  const upstreamTimeout = upstreamTimeoutMs(c.env);
  const base = settings.base_url || c.env.PROVIDER_BASE_URL || "https://api.tokenrouter.com/v1";
  const defaultModel = settings.default_model || c.env.DEFAULT_MODEL || DEFAULT_MODEL_FALLBACK;
  const requestedModel = String(body.model || "").trim() || defaultModel;
  const allowedModels = parseStoredModels(settings.allowed_models);
  let model = requestedModel;
  if (allowedModels.length) {
    const resolved = resolveAllowedModel(requestedModel, allowedModels);
    if (!resolved) {
      return json(c, { error: { message: `Model "${requestedModel}" is not allowed. Allowed models: ${allowedModels.join(", ")}`, type: "invalid_request_error", code: "model_not_allowed", hint: "Use a model ID from GET /v1/models. Short names and -free variants are matched automatically when unambiguous." } }, 400);
    }
    model = resolved;
  } else if (defaultModel) {
    model = resolveAllowedModel(requestedModel, [defaultModel]) || requestedModel;
  }
  body.model = model;
  if (stream) {
    const streamOptions = body.stream_options && typeof body.stream_options === "object" && !Array.isArray(body.stream_options) ? { ...body.stream_options } : {};
    streamOptions.include_usage = true;
    body.stream_options = streamOptions;
  }
  let upstream;
  const upstreamController = new AbortController();
  let upstreamTimer = null;
  let upstreamTimedOut = false;
  let lastUpstreamActivityAt = Date.now();
  let finishStream = null;
  const scheduleUpstreamTimeout = /* @__PURE__ */ __name(() => {
    if (upstreamTimer !== null) return;
    const remaining = Math.max(0, upstreamTimeout - (Date.now() - lastUpstreamActivityAt));
    upstreamTimer = setTimeout(() => {
      upstreamTimer = null;
      if (Date.now() - lastUpstreamActivityAt < upstreamTimeout) {
        scheduleUpstreamTimeout();
        return;
      }
      upstreamTimedOut = true;
      upstreamController.abort();
      if (finishStream) {
        const message = `Provider stream timed out after ${upstreamTimeout / 1e3}s of inactivity`;
        finishStream({ message, code: "upstream_timeout", type: "upstream_error" });
      }
    }, remaining);
  }, "scheduleUpstreamTimeout");
  const armUpstreamTimer = /* @__PURE__ */ __name(() => {
    lastUpstreamActivityAt = Date.now();
    scheduleUpstreamTimeout();
  }, "armUpstreamTimer");
  const clearUpstreamTimer = /* @__PURE__ */ __name(() => {
    if (upstreamTimer !== null) {
      clearTimeout(upstreamTimer);
      upstreamTimer = null;
    }
  }, "clearUpstreamTimer");
  try {
    const urlCheck = validateBaseUrl(base);
    if (!urlCheck.ok) throw new Error(urlCheck.error);
    upstream = await fetchUpstreamWithRetry(`${base.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${providerApiKey}`, "Content-Type": "application/json", "Accept": stream ? "text/event-stream" : "application/json" },
      body: JSON.stringify(body),
      signal: upstreamController.signal,
      redirect: "manual"
    }, {
      arm: armUpstreamTimer,
      clear: clearUpstreamTimer,
      timedOut: () => upstreamTimedOut || upstreamController.signal.aborted
    });
  } catch (err) {
    clearUpstreamTimer();
    console.error("Provider connection failed", err);
    const timedOut = upstreamTimedOut || err?.name === "AbortError";
    const code = timedOut ? "upstream_timeout" : "upstream_connection_failed";
    const message = timedOut ? `Provider request timed out after ${upstreamTimeout / 1e3}s` : diagnosticText(err?.message, 500) || "Provider connection failed";
    queueLog(c, auth.keyId, model, 502, Date.now() - started, null, ip, { message, code, type: "upstream_error" });
    return json(c, { error: { message: timedOut ? "Provider request timed out" : "Provider connection failed", type: "upstream_error", code, hint: upstreamErrorHint(502, code, message) } }, 502);
  }
  const contentType = upstream.headers.get("content-type") || "application/json";
  if (!upstream.ok) {
    let errorText = "";
    try {
      const limited = await readResponseTextLimited(upstream, MAX_UPSTREAM_ERROR_BYTES, armUpstreamTimer);
      if (!limited.tooLarge) errorText = limited.text;
    } catch (err) {
      console.error("Failed reading upstream error body", err);
    } finally {
      clearUpstreamTimer();
    }
    const normalized = normalizeUpstreamError(upstream.status, errorText, contentType);
    const upstreamRetryAfter = upstream.headers.get("retry-after");
    if (upstreamRetryAfter && upstreamRetryAfter.length <= 128 && !/[\r\n]/.test(upstreamRetryAfter)) {
      c.header("Retry-After", upstreamRetryAfter.trim());
    }
    queueLog(c, auth.keyId, model, upstream.status, Date.now() - started, null, ip, errorDiagnosticsFromResponse(normalized));
    const errorStatus = upstream.status >= 300 && upstream.status < 400 ? 502 : upstream.status;
    return json(c, normalized, errorStatus);
  }
  if (stream && upstream.body) {
    const parser = createSseUsageParser();
    const reader = upstream.body.getReader();
    let finished = false;
    let cancelled = false;
    let finalize;
    const completion = new Promise((resolve) => {
      finalize = resolve;
    });
    waitUntil(c, completion.then(
      ({ status, usage, errorInfo }) => logRequest(c.env, auth.keyId, model, status, Date.now() - started, usage, ip, errorInfo, "/v1/chat/completions", detectClientInfo(c)).then((summary) => notifyRequestLogged(c.env, auth.keyId, summary))
    ));
    const finish = /* @__PURE__ */ __name((errorInfo = null, statusOverride = null) => {
      if (finished) return;
      finished = true;
      clearUpstreamTimer();
      finalize({
        status: statusOverride != null ? statusOverride : errorInfo ? 502 : upstream.status,
        usage: parser.end(),
        errorInfo
      });
    }, "finish");
    finishStream = finish;
    armUpstreamTimer();
    const clientStream = new ReadableStream({
      async pull(streamController) {
        try {
          const { done, value } = await reader.read();
          if (cancelled) return;
          if (done) {
            streamController.close();
            finish();
            return;
          }
          armUpstreamTimer();
          parser.push(value);
          streamController.enqueue(value);
        } catch (err) {
          if (cancelled) return;
          const wasTimedOut = upstreamTimedOut;
          const code = wasTimedOut ? "upstream_timeout" : "upstream_read_failed";
          const message = wasTimedOut ? `Provider stream timed out after ${upstreamTimeout / 1e3}s of inactivity` : diagnosticText(err?.message, 500) || "Provider stream failed";
          console.error(wasTimedOut ? "Upstream stream timed out" : "Upstream stream failed", err);
          finish({ message, code, type: "upstream_error" });
          streamController.error(new Error(message));
        }
      },
      async cancel(reason) {
        cancelled = true;
        const completed = parser.completed();
        finish(
          completed ? null : { message: "Client disconnected before the stream finished", code: "client_cancelled", type: "client_error" },
          completed ? null : 499
        );
        await reader.cancel(reason).catch(() => {
        });
      }
    });
    return new Response(clientStream, { status: upstream.status, headers: safeUpstreamHeaders(upstream.headers) });
  }
  let raw2;
  let responseTooLarge = false;
  try {
    const limited = await readResponseTextLimited(upstream, MAX_UPSTREAM_RESPONSE_BYTES, armUpstreamTimer);
    if (limited.tooLarge) {
      responseTooLarge = true;
    } else {
      raw2 = limited.text;
    }
  } catch (err) {
    console.error("Failed reading upstream response", err);
    const wasTimedOut = upstreamTimedOut || err?.name === "AbortError";
    const code = wasTimedOut ? "upstream_timeout" : "upstream_read_failed";
    const message = wasTimedOut ? `Provider response timed out after ${upstreamTimeout / 1e3}s` : diagnosticText(err?.message, 500) || "Provider response could not be read";
    queueLog(c, auth.keyId, model, 502, Date.now() - started, null, ip, { message, code, type: "upstream_error" });
    return json(c, { error: { message: wasTimedOut ? "Provider response timed out" : "Provider response could not be read", type: "upstream_error", code, hint: upstreamErrorHint(502, code, message) } }, 502);
  } finally {
    clearUpstreamTimer();
  }
  if (responseTooLarge) {
    const message = `Provider response exceeded ${MAX_UPSTREAM_RESPONSE_BYTES} bytes`;
    queueLog(c, auth.keyId, model, 502, Date.now() - started, null, ip, { message, code: "upstream_response_too_large", type: "upstream_error" });
    return json(c, { error: { message: "Provider response was too large", type: "upstream_error", code: "upstream_response_too_large", hint: upstreamErrorHint(502, "upstream_response_too_large", message) } }, 502);
  }
  const duration = Date.now() - started;
  let parsed = null;
  try {
    parsed = JSON.parse(raw2);
  } catch {
  }
  queueLog(c, auth.keyId, model, upstream.status, duration, parsed?.usage || null, ip);
  const noBodyStatus = upstream.status === 204 || upstream.status === 205 || upstream.status === 304;
  return new Response(noBodyStatus ? null : raw2, { status: upstream.status, headers: safeUpstreamHeaders(upstream.headers) });
});
function anthropicErrorBody(message, type = "api_error", extra = null) {
  const body = { type: "error", error: { type: type || "api_error", message: String(message || "Request failed") } };
  if (extra && typeof extra === "object") {
    if (extra.code) body.error.code = extra.code;
    if (extra.hint) body.error.hint = extra.hint;
  }
  return body;
}
__name(anthropicErrorBody, "anthropicErrorBody");
function mapAnthropicErrorType(type) {
  const t = String(type || "").toLowerCase();
  if (t.includes("auth") || t === "401") return "authentication_error";
  if (t.includes("permission") || t === "403") return "permission_error";
  if (t.includes("rate") || t.includes("quota") || t.includes("budget") || t === "429") return "rate_limit_error";
  if (t.includes("overload")) return "overloaded_error";
  if (t.includes("not_found") || t === "404") return "not_found_error";
  if (t.includes("too_large") || t === "413") return "request_too_large";
  if (t.includes("invalid") || t.includes("model") || t.includes("400") || t.includes("422")) return "invalid_request_error";
  return "api_error";
}
__name(mapAnthropicErrorType, "mapAnthropicErrorType");
async function anthropicErrorFromResponse(res) {
  let data = null;
  try {
    data = await res.clone().json();
  } catch {
  }
  const src = data && typeof data === "object" && data.error && typeof data.error === "object" ? data.error : {};
  const body = anthropicErrorBody(src.message || "Request failed", mapAnthropicErrorType(src.type || src.code));
  const headers = new Headers();
  headers.set("Content-Type", "application/json; charset=UTF-8");
  const retryAfter = res.headers.get("Retry-After");
  if (retryAfter) headers.set("Retry-After", retryAfter);
  return new Response(JSON.stringify(body), { status: res.status, headers });
}
__name(anthropicErrorFromResponse, "anthropicErrorFromResponse");
function anthropicContentText(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  const parts = [];
  for (const block of content) {
    if (!block || typeof block !== "object") continue;
    if (typeof block.text === "string") parts.push(block.text);
  }
  return parts.join("\n");
}
__name(anthropicContentText, "anthropicContentText");
function anthropicImagePart(block) {
  const src = block && block.source;
  if (!src || typeof src !== "object") return null;
  if (src.type === "base64" && typeof src.data === "string") {
    return { type: "image_url", image_url: { url: `data:${src.media_type || "image/png"};base64,${src.data}` } };
  }
  if (src.type === "url" && typeof src.url === "string") return { type: "image_url", image_url: { url: src.url } };
  return null;
}
__name(anthropicImagePart, "anthropicImagePart");
function appendAnthropicUserMessage(content, out) {
  if (typeof content === "string") {
    out.push({ role: "user", content });
    return;
  }
  if (!Array.isArray(content)) return;
  const toolMessages = [];
  const parts = [];
  for (const block of content) {
    if (!block || typeof block !== "object") continue;
    if (block.type === "tool_result") {
      let text = "";
      if (typeof block.content === "string") text = block.content;
      else if (Array.isArray(block.content)) text = anthropicContentText(block.content);
      else if (block.content != null) text = String(block.content);
      if (!text && block.is_error) text = "Tool execution failed.";
      toolMessages.push({ role: "tool", tool_call_id: String(block.tool_use_id || ""), content: text || "(empty)" });
    } else if (block.type === "text" && typeof block.text === "string") {
      if (block.text !== "") parts.push({ type: "text", text: block.text });
    } else if (block.type === "image") {
      const image = anthropicImagePart(block);
      if (image) parts.push(image);
    }
  }
  for (const msg of toolMessages) out.push(msg);
  if (!parts.length) return;
  if (parts.some((p) => p.type === "image_url")) {
    out.push({ role: "user", content: parts });
  } else {
    out.push({ role: "user", content: parts.map((p) => p.text).join("\n") });
  }
}
__name(appendAnthropicUserMessage, "appendAnthropicUserMessage");
function anthropicAssistantMessage(content) {
  if (typeof content === "string") return { role: "assistant", content };
  if (!Array.isArray(content)) return { role: "assistant", content: "" };
  const texts = [];
  const toolCalls = [];
  for (const block of content) {
    if (!block || typeof block !== "object") continue;
    if (block.type === "text" && typeof block.text === "string") texts.push(block.text);
    else if (block.type === "tool_use") {
      let args = "{}";
      try {
        args = JSON.stringify(block.input && typeof block.input === "object" ? block.input : {});
      } catch {
        args = "{}";
      }
      toolCalls.push({ id: String(block.id || `call_${toolCalls.length}`), type: "function", function: { name: String(block.name || "tool"), arguments: args } });
    }
  }
  const message = { role: "assistant", content: texts.join("") };
  if (toolCalls.length) {
    if (!message.content) message.content = null;
    message.tool_calls = toolCalls;
  }
  return message;
}
__name(anthropicAssistantMessage, "anthropicAssistantMessage");
function anthropicToOpenAIRequest(body, resolvedModel) {
  const messages = [];
  const system = anthropicContentText(body.system);
  if (system) messages.push({ role: "system", content: system });
  for (const message of Array.isArray(body.messages) ? body.messages : []) {
    if (!message || typeof message !== "object") continue;
    if (message.role === "assistant") messages.push(anthropicAssistantMessage(message.content));
    else if (message.role === "user") appendAnthropicUserMessage(message.content, messages);
    else if (typeof message.content === "string") messages.push({ role: String(message.role || "user"), content: message.content });
  }
  const out = { model: resolvedModel, messages };
  const maxTokens = Number(body.max_tokens);
  if (Number.isFinite(maxTokens) && maxTokens > 0) out.max_tokens = Math.trunc(maxTokens);
  if (typeof body.temperature === "number" && Number.isFinite(body.temperature)) out.temperature = body.temperature;
  if (typeof body.top_p === "number" && Number.isFinite(body.top_p)) out.top_p = body.top_p;
  if (Array.isArray(body.stop_sequences)) {
    const stops = body.stop_sequences.filter((s) => typeof s === "string" && s).slice(0, 8);
    if (stops.length) out.stop = stops;
  }
  if (Array.isArray(body.tools) && body.tools.length) {
    const tools = [];
    for (const tool of body.tools) {
      if (!tool || typeof tool !== "object") continue;
      if (!tool.name || !tool.input_schema || typeof tool.input_schema !== "object") continue;
      tools.push({
        type: "function",
        function: {
          name: String(tool.name),
          description: typeof tool.description === "string" ? tool.description : "",
          parameters: tool.input_schema
        }
      });
    }
    if (tools.length) {
      out.tools = tools;
      const choice = body.tool_choice;
      if (choice && typeof choice === "object") {
        if (choice.type === "any") out.tool_choice = "required";
        else if (choice.type === "none") out.tool_choice = "none";
        else if (choice.type === "tool" && choice.name) out.tool_choice = { type: "function", function: { name: String(choice.name) } };
        else if (choice.type === "auto") out.tool_choice = "auto";
      }
    }
  }
  if (body.stream === true) {
    out.stream = true;
    out.stream_options = { include_usage: true };
  }
  return out;
}
__name(anthropicToOpenAIRequest, "anthropicToOpenAIRequest");
function parseToolArguments(rawArgs) {
  if (rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs)) return rawArgs;
  if (typeof rawArgs !== "string" || !rawArgs.trim()) return {};
  try {
    const parsed = JSON.parse(rawArgs);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    return { value: parsed };
  } catch {
    return {};
  }
}
__name(parseToolArguments, "parseToolArguments");
function mapAnthropicStopReason(reason) {
  const r = String(reason || "").toLowerCase();
  if (r === "length") return "max_tokens";
  if (r === "tool_calls" || r === "function_call") return "tool_use";
  return "end_turn";
}
__name(mapAnthropicStopReason, "mapAnthropicStopReason");
function openAIToAnthropicResponse(parsed, model) {
  const choice = parsed && Array.isArray(parsed.choices) ? parsed.choices[0] || {} : {};
  const message = choice.message && typeof choice.message === "object" ? choice.message : {};
  const content = [];
  const text = typeof message.content === "string" ? message.content : Array.isArray(message.content) ? message.content.map((part) => part && typeof part.text === "string" ? part.text : "").join("") : "";
  if (text) content.push({ type: "text", text });
  const toolCalls = Array.isArray(message.tool_calls) ? message.tool_calls : [];
  for (const call of toolCalls) {
    if (!call || typeof call !== "object") continue;
    const fn = call.function && typeof call.function === "object" ? call.function : {};
    const id = String(call.id || `toolu_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`);
    content.push({ type: "tool_use", id, name: String(fn.name || "tool"), input: parseToolArguments(fn.arguments) });
  }
  if (!content.length) content.push({ type: "text", text: "" });
  const hasToolUse = content.some((block) => block.type === "tool_use");
  const usage = parsed && parsed.usage && typeof parsed.usage === "object" ? parsed.usage : {};
  const inputTokens = toTokenCount(usage.prompt_tokens) || toTokenCount(usage.input_tokens);
  const outputTokens = toTokenCount(usage.completion_tokens) || toTokenCount(usage.output_tokens);
  const stopReason = hasToolUse && choice.finish_reason !== "length" ? "tool_use" : mapAnthropicStopReason(choice.finish_reason);
  return {
    id: `msg_${crypto.randomUUID().replace(/-/g, "")}`,
    type: "message",
    role: "assistant",
    model: model || (parsed && typeof parsed.model === "string" ? parsed.model : ""),
    content,
    stop_reason: stopReason,
    stop_sequence: null,
    usage: { input_tokens: inputTokens, output_tokens: outputTokens }
  };
}
__name(openAIToAnthropicResponse, "openAIToAnthropicResponse");
function createAnthropicStreamTranslator(model) {
  const messageId = `msg_${crypto.randomUUID().replace(/-/g, "")}`;
  const toolBlocks = /* @__PURE__ */ new Map();
  let nextIndex = 0;
  let textIndex = -1;
  let finishReason = null;
  let usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
  let hasToolUse = false;
  let sawDone = false;
  let started = false;
  let ended = false;
  let buffer = "";
  const decoder = new TextDecoder();
  const sse = /* @__PURE__ */ __name((event, payload) => `event: ${event}
data: ${JSON.stringify(payload)}

`, "sse");
  const startEvent = /* @__PURE__ */ __name(() => sse("message_start", {
    type: "message_start",
    message: {
      id: messageId,
      type: "message",
      role: "assistant",
      model: model || "",
      content: [],
      stop_reason: null,
      stop_sequence: null,
      usage: { input_tokens: 0, output_tokens: 0 }
    }
  }), "startEvent");
  let pendingText = "";
  function handlePayload(payload) {
    if (!payload || typeof payload !== "object") return;
    if (payload.usage && typeof payload.usage === "object") {
      const prompt = toTokenCount(payload.usage.prompt_tokens);
      const completion = toTokenCount(payload.usage.completion_tokens);
      usage = {
        prompt_tokens: prompt,
        completion_tokens: completion,
        total_tokens: toTokenCount(payload.usage.total_tokens) || prompt + completion
      };
    }
    const choice = Array.isArray(payload.choices) ? payload.choices[0] : null;
    if (!choice || typeof choice !== "object") return;
    if (choice.finish_reason) finishReason = choice.finish_reason;
    const delta = choice.delta && typeof choice.delta === "object" ? choice.delta : {};
    if (typeof delta.content === "string" && delta.content) {
      if (textIndex === -1) {
        textIndex = nextIndex++;
        pendingText += sse("content_block_start", { type: "content_block_start", index: textIndex, content_block: { type: "text", text: "" } });
      }
      pendingText += sse("content_block_delta", { type: "content_block_delta", index: textIndex, delta: { type: "text_delta", text: delta.content } });
    }
    if (Array.isArray(delta.tool_calls)) {
      delta.tool_calls.forEach((call, position) => {
        if (!call || typeof call !== "object") return;
        const key = Number.isInteger(call.index) ? call.index : position;
        let block = toolBlocks.get(key);
        if (!block) {
          block = { id: "", name: "", args: [] };
          toolBlocks.set(key, block);
        }
        if (call.id) block.id = String(call.id);
        const fn = call.function && typeof call.function === "object" ? call.function : {};
        if (typeof fn.name === "string" && fn.name) {
          if (!block.name) block.name = fn.name;
          else if (block.name !== fn.name && !block.name.startsWith(fn.name)) block.name += fn.name;
        }
        if (typeof fn.arguments === "string") block.args.push(fn.arguments);
        else if (fn.arguments && typeof fn.arguments === "object") block.args.push(JSON.stringify(fn.arguments));
      });
    }
  }
  __name(handlePayload, "handlePayload");
  function handleLine(line) {
    if (line.endsWith("\r")) line = line.slice(0, -1);
    if (!line || line.startsWith(":") || !line.startsWith("data:")) return;
    let data = line.slice(5);
    if (data.startsWith(" ")) data = data.slice(1);
    if (!data) return;
    if (data === "[DONE]") {
      sawDone = true;
      return;
    }
    let payload;
    try {
      payload = JSON.parse(data);
    } catch {
      return;
    }
    handlePayload(payload);
  }
  __name(handleLine, "handleLine");
  function drainText() {
    const out = pendingText;
    pendingText = "";
    return out;
  }
  __name(drainText, "drainText");
  return {
    begin() {
      if (started) return "";
      started = true;
      return startEvent();
    },
    push(chunk) {
      if (!started) {
        started = true;
        pendingText += startEvent();
      }
      buffer += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
      let start = 0;
      let newline;
      while ((newline = buffer.indexOf("\n", start)) !== -1) {
        handleLine(buffer.slice(start, newline));
        start = newline + 1;
      }
      if (start > 0) buffer = buffer.slice(start);
      if (buffer.length > MAX_SSE_BUFFER_CHARS) buffer = "";
      return drainText();
    },
    end() {
      if (ended) return "";
      ended = true;
      if (!started) {
        started = true;
        pendingText += startEvent();
      }
      if (buffer) {
        handleLine(buffer);
        buffer = "";
      }
      if (textIndex !== -1) {
        pendingText += sse("content_block_stop", { type: "content_block_stop", index: textIndex });
        textIndex = -1;
      }
      const blocks = [...toolBlocks.entries()].sort((a, b) => a[0] - b[0]);
      for (const [, block] of blocks) {
        if (!block.name) continue;
        const index = nextIndex++;
        const id = block.id || `toolu_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
        hasToolUse = true;
        pendingText += sse("content_block_start", { type: "content_block_start", index, content_block: { type: "tool_use", id, name: block.name, input: {} } });
        const args = block.args.join("");
        if (args) pendingText += sse("content_block_delta", { type: "content_block_delta", index, delta: { type: "input_json_delta", partial_json: args } });
        pendingText += sse("content_block_stop", { type: "content_block_stop", index });
      }
      const stopReason = hasToolUse && finishReason !== "length" ? "tool_use" : mapAnthropicStopReason(finishReason);
      pendingText += sse("message_delta", { type: "message_delta", delta: { stop_reason: stopReason, stop_sequence: null }, usage: { input_tokens: usage.prompt_tokens, output_tokens: usage.completion_tokens } });
      pendingText += sse("message_stop", { type: "message_stop" });
      return drainText();
    },
    error(message, type = "api_error") {
      return sse("error", { type: "error", error: { type, message: String(message || "Stream failed") } });
    },
    usage() {
      return { ...usage };
    },
    completed() {
      return sawDone;
    }
  };
}
__name(createAnthropicStreamTranslator, "createAnthropicStreamTranslator");
function estimateAnthropicInputTokens(body) {
  let chars = 0;
  const add = /* @__PURE__ */ __name((value) => {
    if (typeof value === "string") chars += value.length;
    else if (Array.isArray(value)) value.forEach(add);
    else if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) {
        if (k === "cache_control" || k === "type") continue;
        add(k);
        add(v);
      }
    }
  }, "add");
  add(body && typeof body === "object" ? { system: body.system, messages: body.messages, tools: body.tools } : null);
  return Math.max(1, Math.ceil(chars / 4));
}
__name(estimateAnthropicInputTokens, "estimateAnthropicInputTokens");
app.post("/v1/messages/count_tokens", async (c) => {
  const auth = await authenticate(c);
  if (!auth.ok) return json(c, anthropicErrorBody(auth.error, "authentication_error"), 401);
  const maxBytes = maxBodyBytes(c.env);
  const parsedBody = await readJsonLimited(c, maxBytes);
  if (parsedBody.error) return json(c, anthropicErrorBody(`Request body too large (max ${maxBytes} bytes)`, "request_too_large"), 413);
  const body = parsedBody.value;
  if (!body || typeof body !== "object" || Array.isArray(body) || !Array.isArray(body.messages)) {
    return json(c, anthropicErrorBody("A valid JSON body with messages[] is required", "invalid_request_error"), 400);
  }
  return json(c, { input_tokens: estimateAnthropicInputTokens(body) });
});
app.post("/v1/messages", async (c) => {
  const started = Date.now();
  const ip = getClientIp(c);
  const auth = await authenticate(c);
  if (!auth.ok) return json(c, anthropicErrorBody(auth.error, "authentication_error"), 401);
  const settings = auth.settings;
  const providerApiKey = validProviderKey(settings.TOKENROUTER_API_KEY) || validProviderKey(c.env.PROVIDER_API_KEY) || validProviderKey(c.env.TOKENROUTER_API_KEY);
  if (!providerApiKey) {
    return json(c, anthropicErrorBody("TOKENROUTER_API_KEY is not configured in Admin Provider settings or PROVIDER_API_KEY environment secret", "api_error"), 503);
  }
  const budgetResponse = budgetExceededResponse(c, auth.key);
  if (budgetResponse) return anthropicErrorFromResponse(budgetResponse);
  const rateLimitResponse = await checkRateLimit(c, auth.keyId, auth.key);
  if (rateLimitResponse) return anthropicErrorFromResponse(rateLimitResponse);
  const maxBytes = maxBodyBytes(c.env);
  const parsedBody = await readJsonLimited(c, maxBytes);
  if (parsedBody.error) return json(c, anthropicErrorBody(`Request body too large (max ${maxBytes} bytes)`, "request_too_large"), 413);
  const body = parsedBody.value;
  if (!body || typeof body !== "object" || Array.isArray(body) || !Array.isArray(body.messages)) {
    return json(c, anthropicErrorBody("A valid JSON body with messages[] is required", "invalid_request_error"), 400);
  }
  if (body.model != null && typeof body.model !== "string") return json(c, anthropicErrorBody("model must be a string", "invalid_request_error"), 400);
  if (typeof body.model === "string" && (body.model.length > 200 || /[\u0000-\u001f\u007f]/.test(body.model))) {
    return json(c, anthropicErrorBody("model must be at most 200 characters and contain no control characters", "invalid_request_error"), 400);
  }
  const stream = body.stream === true;
  const upstreamTimeout = upstreamTimeoutMs(c.env);
  const base = settings.base_url || c.env.PROVIDER_BASE_URL || "https://api.tokenrouter.com/v1";
  const defaultModel = settings.default_model || c.env.DEFAULT_MODEL || DEFAULT_MODEL_FALLBACK;
  const requestedModel = String(body.model || "").trim() || defaultModel;
  const allowedModels = parseStoredModels(settings.allowed_models);
  let model = requestedModel;
  if (allowedModels.length) {
    const resolved = resolveAllowedModel(requestedModel, allowedModels);
    if (!resolved) {
      return json(c, anthropicErrorBody(`Model "${requestedModel}" is not allowed. Allowed models: ${allowedModels.join(", ")}`, "invalid_request_error"), 400);
    }
    model = resolved;
  } else if (defaultModel) {
    model = resolveAllowedModel(requestedModel, [defaultModel]) || requestedModel;
  }
  const upstreamBody = anthropicToOpenAIRequest(body, model);
  upstreamBody.model = model;
  let upstream;
  const upstreamController = new AbortController();
  let upstreamTimer = null;
  let upstreamTimedOut = false;
  let lastUpstreamActivityAt = Date.now();
  let finishStream = null;
  const scheduleUpstreamTimeout = /* @__PURE__ */ __name(() => {
    if (upstreamTimer !== null) return;
    const remaining = Math.max(0, upstreamTimeout - (Date.now() - lastUpstreamActivityAt));
    upstreamTimer = setTimeout(() => {
      upstreamTimer = null;
      if (Date.now() - lastUpstreamActivityAt < upstreamTimeout) {
        scheduleUpstreamTimeout();
        return;
      }
      upstreamTimedOut = true;
      upstreamController.abort();
      if (finishStream) {
        const message = `Provider stream timed out after ${upstreamTimeout / 1e3}s of inactivity`;
        finishStream({ message, code: "upstream_timeout", type: "upstream_error" });
      }
    }, remaining);
  }, "scheduleUpstreamTimeout");
  const armUpstreamTimer = /* @__PURE__ */ __name(() => {
    lastUpstreamActivityAt = Date.now();
    scheduleUpstreamTimeout();
  }, "armUpstreamTimer");
  const clearUpstreamTimer = /* @__PURE__ */ __name(() => {
    if (upstreamTimer !== null) {
      clearTimeout(upstreamTimer);
      upstreamTimer = null;
    }
  }, "clearUpstreamTimer");
  try {
    const urlCheck = validateBaseUrl(base);
    if (!urlCheck.ok) throw new Error(urlCheck.error);
    upstream = await fetchUpstreamWithRetry(`${base.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${providerApiKey}`, "Content-Type": "application/json", "Accept": stream ? "text/event-stream" : "application/json" },
      body: JSON.stringify(upstreamBody),
      signal: upstreamController.signal,
      redirect: "manual"
    }, {
      arm: armUpstreamTimer,
      clear: clearUpstreamTimer,
      timedOut: () => upstreamTimedOut || upstreamController.signal.aborted
    });
  } catch (err) {
    clearUpstreamTimer();
    console.error("Provider connection failed", err);
    const timedOut = upstreamTimedOut || err?.name === "AbortError";
    const code = timedOut ? "upstream_timeout" : "upstream_connection_failed";
    const message = timedOut ? `Provider request timed out after ${upstreamTimeout / 1e3}s` : diagnosticText(err?.message, 500) || "Provider connection failed";
    queueLog(c, auth.keyId, model, 502, Date.now() - started, null, ip, { message, code, type: "upstream_error" }, "/v1/messages");
    return json(c, anthropicErrorBody(timedOut ? "Provider request timed out" : "Provider connection failed", "api_error"), 502);
  }
  const contentType = upstream.headers.get("content-type") || "application/json";
  if (!upstream.ok) {
    let errorText = "";
    try {
      const limited = await readResponseTextLimited(upstream, MAX_UPSTREAM_ERROR_BYTES, armUpstreamTimer);
      if (!limited.tooLarge) errorText = limited.text;
    } catch (err) {
      console.error("Failed reading upstream error body", err);
    } finally {
      clearUpstreamTimer();
    }
    const normalized = normalizeUpstreamError(upstream.status, errorText, contentType);
    const upstreamRetryAfter = upstream.headers.get("retry-after");
    if (upstreamRetryAfter && upstreamRetryAfter.length <= 128 && !/[\r\n]/.test(upstreamRetryAfter)) c.header("Retry-After", upstreamRetryAfter.trim());
    queueLog(c, auth.keyId, model, upstream.status, Date.now() - started, null, ip, errorDiagnosticsFromResponse(normalized), "/v1/messages");
    const errorStatus = upstream.status >= 300 && upstream.status < 400 ? 502 : upstream.status;
    return json(c, anthropicErrorBody(normalized?.error?.message || "Provider request failed", mapAnthropicErrorType(normalized?.error?.type || normalized?.error?.code || upstream.status)), errorStatus);
  }
  if (stream && upstream.body) {
    const translator = createAnthropicStreamTranslator(model);
    const reader = upstream.body.getReader();
    let finished = false;
    let cancelled = false;
    let finalize;
    const completion = new Promise((resolve) => {
      finalize = resolve;
    });
    waitUntil(c, completion.then(({ status, usage, errorInfo }) => logRequest(c.env, auth.keyId, model, status, Date.now() - started, usage, ip, errorInfo, "/v1/messages", detectClientInfo(c)).then((summary) => notifyRequestLogged(c.env, auth.keyId, summary))));
    const finish = /* @__PURE__ */ __name((errorInfo = null, statusOverride = null) => {
      if (finished) return;
      finished = true;
      clearUpstreamTimer();
      finalize({
        status: statusOverride != null ? statusOverride : errorInfo ? 502 : upstream.status,
        usage: translator.usage(),
        errorInfo
      });
    }, "finish");
    let sentBegin = false;
    let streamClosed = false;
    let streamControllerRef = null;
    const closeClient = /* @__PURE__ */ __name((controller, extra = "") => {
      if (streamClosed || !controller) return;
      streamClosed = true;
      try {
        if (extra) controller.enqueue(encoder.encode(extra));
        controller.close();
      } catch {
      }
    }, "closeClient");
    finishStream = /* @__PURE__ */ __name((errorInfo) => {
      closeClient(streamControllerRef, translator.error(errorInfo?.message || "Provider stream failed", "api_error"));
      finish(errorInfo);
    }, "finishStream");
    armUpstreamTimer();
    const clientStream = new ReadableStream({
      async pull(controller) {
        streamControllerRef = controller;
        try {
          if (!sentBegin) {
            sentBegin = true;
            const first = translator.begin();
            if (first) controller.enqueue(encoder.encode(first));
          }
          const { done, value } = await reader.read();
          if (cancelled) return;
          if (done) {
            const tail = translator.end();
            closeClient(controller, tail);
            finish();
            return;
          }
          armUpstreamTimer();
          const out = translator.push(value);
          if (out) controller.enqueue(encoder.encode(out));
          else controller.enqueue(encoder.encode('event: ping\ndata: {"type":"ping"}\n\n'));
        } catch (err) {
          if (cancelled) return;
          const wasTimedOut = upstreamTimedOut;
          const code = wasTimedOut ? "upstream_timeout" : "upstream_read_failed";
          const message = wasTimedOut ? `Provider stream timed out after ${upstreamTimeout / 1e3}s of inactivity` : diagnosticText(err?.message, 500) || "Provider stream failed";
          console.error(wasTimedOut ? "Upstream stream timed out" : "Upstream stream failed", err);
          closeClient(controller, translator.error(message, "api_error"));
          finish({ message, code, type: "upstream_error" });
        }
      },
      async cancel(reason) {
        cancelled = true;
        streamClosed = true;
        const completed = translator.completed();
        finish(
          completed ? null : { message: "Client disconnected before the stream finished", code: "client_cancelled", type: "client_error" },
          completed ? null : 499
        );
        await reader.cancel(reason).catch(() => {
        });
      }
    });
    return new Response(clientStream, {
      status: 200,
      headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" }
    });
  }
  let raw2;
  let responseTooLarge = false;
  try {
    const limited = await readResponseTextLimited(upstream, MAX_UPSTREAM_RESPONSE_BYTES, armUpstreamTimer);
    if (limited.tooLarge) responseTooLarge = true;
    else raw2 = limited.text;
  } catch (err) {
    const wasTimedOut = upstreamTimedOut || err?.name === "AbortError";
    const code = wasTimedOut ? "upstream_timeout" : "upstream_read_failed";
    const message = wasTimedOut ? `Provider response timed out after ${upstreamTimeout / 1e3}s` : diagnosticText(err?.message, 500) || "Provider response could not be read";
    queueLog(c, auth.keyId, model, 502, Date.now() - started, null, ip, { message, code, type: "upstream_error" }, "/v1/messages");
    return json(c, anthropicErrorBody(wasTimedOut ? "Provider response timed out" : "Provider response could not be read", "api_error"), 502);
  } finally {
    clearUpstreamTimer();
  }
  if (responseTooLarge) {
    const message = `Provider response exceeded ${MAX_UPSTREAM_RESPONSE_BYTES} bytes`;
    queueLog(c, auth.keyId, model, 502, Date.now() - started, null, ip, { message, code: "upstream_response_too_large", type: "upstream_error" }, "/v1/messages");
    return json(c, anthropicErrorBody("Provider response was too large", "api_error"), 502);
  }
  const duration = Date.now() - started;
  let parsed = null;
  try {
    parsed = JSON.parse(raw2);
  } catch {
  }
  if (!parsed || typeof parsed !== "object") {
    queueLog(c, auth.keyId, model, 502, duration, null, ip, { message: "Provider returned an invalid JSON response", code: "upstream_invalid_response", type: "upstream_error" }, "/v1/messages");
    return json(c, anthropicErrorBody("Provider returned an invalid response", "api_error"), 502);
  }
  queueLog(c, auth.keyId, model, upstream.status, duration, parsed.usage || null, ip, null, "/v1/messages");
  return json(c, openAIToAnthropicResponse(parsed, model), upstream.status);
});
async function getSettings(c) {
  syncCacheScope(c.env);
  const nowMs = Date.now();
  if (settingsCache && settingsCache.expiresAt > nowMs) return settingsCache.value;
  if (settingsPending) return settingsPending;
  const db = c.env.DB;
  const version = settingsVersion;
  const ttlMs = cacheTtlMs(c.env, "SETTINGS_CACHE_TTL_MS", DEFAULT_SETTINGS_CACHE_TTL_MS);
  const pending = (async () => {
    const result = supabaseConfig(c.env) ? { results: await supabaseSelect(c.env, "settings", { select: "key,value" }) } : await db.prepare("SELECT key,value FROM settings").all();
    const value = Object.freeze(Object.fromEntries((result.results || []).filter((x) => x && !isInternalSettingKey(x.key)).map((x) => [x.key, x.value])));
    if (version === settingsVersion) {
      settingsCache = ttlMs > 0 ? { value, expiresAt: Date.now() + ttlMs } : null;
    }
    return value;
  })();
  settingsPending = pending;
  try {
    const value = await pending;
    if (version === settingsVersion) return value;
  } finally {
    if (settingsPending === pending) settingsPending = null;
  }
  return getSettings(c);
}
__name(getSettings, "getSettings");
async function loadKeyRow(c, tokenHash) {
  syncCacheScope(c.env);
  const nowMs = Date.now();
  const cached = keyCache.get(tokenHash);
  if (cached) {
    if (cached.expiresAt > nowMs) return cached.row;
    deleteKeyCacheEntry(tokenHash);
  }
  const pending = keyLookups.get(tokenHash);
  if (pending) return pending;
  const db = c.env.DB;
  const version = keyCacheVersion;
  const lookup = (async () => {
    let raw2;
    if (supabaseConfig(c.env)) {
      const rows = await supabaseSelect(c.env, "api_keys", {
        select: "id,name,key_prefix,last_used_at,rate_limit_rpm,monthly_token_budget,tokens_used_month,usage_period",
        key_hash: `eq.${tokenHash}`,
        revoked_at: "is.null",
        limit: "1"
      });
      raw2 = Array.isArray(rows) ? rows[0] || null : null;
    } else if (schemaSupported("keyLimits")) {
      try {
        raw2 = await db.prepare("SELECT id, name, key_prefix, last_used_at, rate_limit_rpm, monthly_token_budget, tokens_used_month, usage_period FROM api_keys WHERE key_hash=? AND revoked_at IS NULL").bind(tokenHash).first();
      } catch (err) {
        if (!KEY_LIMIT_COLUMN_RE.test(String(err?.message || err))) throw err;
        markSchemaMissing("keyLimits");
        raw2 = await db.prepare("SELECT id, name, key_prefix, last_used_at FROM api_keys WHERE key_hash=? AND revoked_at IS NULL").bind(tokenHash).first();
      }
    } else {
      raw2 = await db.prepare("SELECT id, name, key_prefix, last_used_at FROM api_keys WHERE key_hash=? AND revoked_at IS NULL").bind(tokenHash).first();
    }
    const ttlMs = cacheTtlMs(c.env, "AUTH_CACHE_TTL_MS", DEFAULT_AUTH_CACHE_TTL_MS);
    if (!raw2) {
      const negativeTtlMs = Math.min(ttlMs, NEGATIVE_KEY_CACHE_TTL_MS);
      if (negativeTtlMs > 0 && version === keyCacheVersion) setKeyCache(tokenHash, null, Date.now() + negativeTtlMs);
      return null;
    }
    const row = { ...raw2 };
    if (ttlMs > 0 && version === keyCacheVersion) setKeyCache(tokenHash, row, Date.now() + ttlMs);
    return row;
  })();
  keyLookups.set(tokenHash, lookup);
  try {
    return await lookup;
  } finally {
    if (keyLookups.get(tokenHash) === lookup) keyLookups.delete(tokenHash);
  }
}
__name(loadKeyRow, "loadKeyRow");
function updateKeyLastUsedWithMirror(env, keyId, lastUsedAt) {
  return (async () => {
    try {
      await env.DB.prepare("UPDATE api_keys SET last_used_at=? WHERE id=?").bind(lastUsedAt, keyId).run();
      if (standbyMirrorConfigured(env)) {
        await mirrorKeyLastUsedToSupabase(env, keyId, lastUsedAt);
      }
    } catch (err) {
      if (recordD1Failure(env, err) && supabaseCredentials(env)) {
        await drainStandbyTasks();
        try {
          await supabaseUpdate(
            env,
            "api_keys",
            { id: `eq.${keyId}`, revoked_at: "is.null" },
            { last_used_at: lastUsedAt },
            { prefer: "return=minimal" }
          );
        } catch (fallbackErr) {
          console.error("Last-used Supabase fallback failed", fallbackErr);
        }
        return;
      }
      console.error("Last-used update failed", err);
    }
  })();
}
__name(updateKeyLastUsedWithMirror, "updateKeyLastUsedWithMirror");
async function authenticate(c) {
  const authHeader = c.req.header("Authorization") || "";
  const match2 = /^Bearer\s+(\S+)\s*$/i.exec(authHeader.trim());
  const apiKeyHeader = (c.req.header("x-api-key") || "").trim();
  const token = match2 ? match2[1] : /^sk-(?:ozollm|ozo|gw)-/.test(apiKeyHeader) ? apiKeyHeader.split(/\s+/)[0] : "";
  if (!token) return { ok: false, error: "Missing bearer API key" };
  if (token.length > 256 || !/^sk-(?:ozollm|ozo|gw)-[A-Za-z0-9_-]+$/.test(token)) return { ok: false, error: "Invalid or revoked API key" };
  const tokenHash = await sha2562(token);
  const [row, settings] = await Promise.all([loadKeyRow(c, tokenHash), getSettings(c)]);
  if (!row) return { ok: false, error: "Invalid or revoked API key" };
  const nowMs = Date.now();
  const lastUsed = row.last_used_at ? Date.parse(row.last_used_at) : 0;
  if (!lastUsed || nowMs - lastUsed >= LAST_USED_UPDATE_MS) {
    row.last_used_at = new Date(nowMs).toISOString();
    if (supabaseConfig(c.env)) {
      waitUntil(c, supabaseUpdate(c.env, "api_keys", { id: `eq.${row.id}`, revoked_at: "is.null" }, { last_used_at: row.last_used_at }, { prefer: "return=minimal" }));
    } else {
      waitUntil(c, updateKeyLastUsedWithMirror(c.env, row.id, row.last_used_at));
    }
  }
  return { ok: true, keyId: row.id, key: row, settings };
}
__name(authenticate, "authenticate");
function validProviderKey(value) {
  if (typeof value !== "string") return "";
  const key = value.trim();
  if (!key || key.length > 512 || !/^[\x21-\x7e]+$/.test(key)) return "";
  return key;
}
__name(validProviderKey, "validProviderKey");
function parseLimit(value, max) {
  if (value === void 0 || value === null || value === "") return { ok: true, value: 0 };
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) return { ok: false, value: 0 };
  return { ok: true, value: Math.min(n, max) };
}
__name(parseLimit, "parseLimit");
async function insertApiKey(db, row) {
  const variants = [];
  if (row.secret != null) {
    variants.push({ secret: true, limits: true });
    variants.push({ secret: false, limits: true });
    variants.push({ secret: true, limits: false });
  } else {
    variants.push({ secret: false, limits: true });
  }
  variants.push({ secret: false, limits: false });
  let lastErr = null;
  for (const opt of variants) {
    if (!opt.limits && (row.rpm || row.budget)) continue;
    const cols = ["id", "name", "key_hash", "key_prefix"];
    const vals = [row.id, row.name, row.keyHash, row.keyPrefix];
    if (opt.secret) {
      cols.push("key_secret");
      vals.push(row.secret);
    }
    cols.push("created_at");
    vals.push(row.createdAt);
    if (opt.limits) {
      cols.push("rate_limit_rpm", "monthly_token_budget");
      vals.push(row.rpm, row.budget);
    }
    try {
      await db.prepare(`INSERT INTO api_keys (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).bind(...vals).run();
      return { ok: true, secret: opt.secret, limits: opt.limits };
    } catch (err) {
      const message = String(err?.message || err);
      if (KEY_SECRET_COLUMN_RE.test(message) || KEY_LIMIT_COLUMN_RE.test(message)) {
        lastErr = err;
        continue;
      }
      throw err;
    }
  }
  return { ok: false, secret: false, limits: false, error: lastErr };
}
__name(insertApiKey, "insertApiKey");
function normalizeModelList(value) {
  const parts = Array.isArray(value) ? value : String(value ?? "").split(/[\n,]+/);
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const part of parts) {
    const model = String(part ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);
    if (!model || seen.has(model)) continue;
    seen.add(model);
    out.push(model);
    if (out.length >= 100) break;
  }
  return out;
}
__name(normalizeModelList, "normalizeModelList");
function parseStoredModels(raw2) {
  if (raw2 === parsedModelsRaw) return parsedModelsValue;
  let models = [];
  if (raw2) {
    try {
      models = normalizeModelList(JSON.parse(raw2));
    } catch {
      models = normalizeModelList(raw2);
    }
  }
  parsedModelsRaw = raw2;
  parsedModelsValue = models;
  return models;
}
__name(parseStoredModels, "parseStoredModels");
function stripModelPrefix(model) {
  let value = String(model || "").trim().toLowerCase();
  const slash = value.lastIndexOf("/");
  if (slash !== -1) value = value.slice(slash + 1);
  return value;
}
__name(stripModelPrefix, "stripModelPrefix");
function stripFreeSuffix(value) {
  return String(value || "").replace(/(?:-|:)_?free$/i, "");
}
__name(stripFreeSuffix, "stripFreeSuffix");
function resolveAllowedModel(requestedModel, allowedModels) {
  const requested = String(requestedModel || "").trim();
  if (!requested) return null;
  if (allowedModels.includes(requested)) return requested;
  const short = stripModelPrefix(requested);
  if (!short) return null;
  const shortMatches = allowedModels.filter((id) => stripModelPrefix(id) === short);
  if (shortMatches.length === 1) return shortMatches[0];
  if (shortMatches.length > 1) return null;
  const base = stripFreeSuffix(short);
  if (!base) return null;
  const baseMatches = allowedModels.filter((id) => stripFreeSuffix(stripModelPrefix(id)) === base);
  return baseMatches.length === 1 ? baseMatches[0] : null;
}
__name(resolveAllowedModel, "resolveAllowedModel");
var DEFAULT_MAX_BODY_BYTES = 1048576;
var MAX_BODY_BYTES_LIMIT = 10485760;
function maxBodyBytes(env) {
  const configured = Number(env?.MAX_BODY_BYTES);
  if (!Number.isFinite(configured) || configured <= 0) return DEFAULT_MAX_BODY_BYTES;
  return Math.min(Math.trunc(configured), MAX_BODY_BYTES_LIMIT);
}
__name(maxBodyBytes, "maxBodyBytes");
var DEFAULT_UPSTREAM_TIMEOUT_MS = 12e4;
var MIN_UPSTREAM_TIMEOUT_MS = 1e3;
var MAX_UPSTREAM_TIMEOUT_MS = 6e5;
function upstreamTimeoutMs(env) {
  const configured = Number(env?.UPSTREAM_TIMEOUT_MS);
  if (!Number.isFinite(configured) || configured <= 0) return DEFAULT_UPSTREAM_TIMEOUT_MS;
  return Math.min(Math.max(Math.trunc(configured), MIN_UPSTREAM_TIMEOUT_MS), MAX_UPSTREAM_TIMEOUT_MS);
}
__name(upstreamTimeoutMs, "upstreamTimeoutMs");
async function readJsonLimited(c, maxBytes) {
  const lengthHeader = c.req.header("Content-Length");
  if (lengthHeader) {
    const length = Number(lengthHeader);
    if (Number.isFinite(length) && length > maxBytes) return { error: "payload_too_large", value: null };
  }
  let text;
  try {
    const stream = c.req.raw.body;
    if (!stream) return { error: null, value: null };
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    const parts = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {
          });
          return { error: "payload_too_large", value: null };
        }
        parts.push(decoder.decode(value, { stream: true }));
      }
    } catch {
      await reader.cancel().catch(() => {
      });
      return { error: null, value: null };
    }
    parts.push(decoder.decode());
    text = parts.join("");
  } catch {
    return { error: null, value: null };
  }
  try {
    return { error: null, value: JSON.parse(text) };
  } catch {
    return { error: null, value: null };
  }
}
__name(readJsonLimited, "readJsonLimited");
async function readResponseTextLimited(response, maxBytes, onProgress = null) {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    try {
      await response.body?.cancel();
    } catch {
    }
    return { text: "", tooLarge: true };
  }
  if (!response.body) return { text: "", tooLarge: false };
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (onProgress) onProgress();
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {
      });
      return { text: "", tooLarge: true };
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(merged), tooLarge: false };
}
__name(readResponseTextLimited, "readResponseTextLimited");
function budgetExceededResponse(c, key) {
  const budget = Number(key?.monthly_token_budget || 0);
  if (budget <= 0) return null;
  const period = (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
  const used = key?.usage_period === period ? Number(key.tokens_used_month || 0) : 0;
  if (used < budget) return null;
  const nowDate = /* @__PURE__ */ new Date();
  const nextMonth = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth() + 1, 1);
  c.header("Retry-After", String(Math.max(1, Math.ceil((nextMonth - Date.now()) / 1e3))));
  return json(c, {
    error: {
      message: `Monthly token budget exceeded (${used}/${budget} tokens used). It resets on the first day of next month (UTC).`,
      type: "insufficient_quota",
      code: "insufficient_quota",
      hint: "Wait for the monthly reset shown by Retry-After, or ask the gateway operator to raise this key's monthly token budget."
    }
  }, 429);
}
__name(budgetExceededResponse, "budgetExceededResponse");
async function checkRateLimit(c, keyId, key) {
  const rpm = Number(key?.rate_limit_rpm || 0);
  if (rpm <= 0) return null;
  const windowStart = Math.floor(Date.now() / 6e4);
  let count = 0;
  try {
    if (supabaseConfig(c.env)) {
      count = Number(await supabaseRpc(c.env, "gateway_rate_window_hit", { p_key_id: keyId, p_window_start: windowStart }) || 0);
    } else {
      if (!schemaSupported("rateWindows")) return null;
      try {
        const row = await c.env.DB.prepare(
          `INSERT INTO api_key_rate_windows (api_key_id, window_start, requests) VALUES (?,?,1)
           ON CONFLICT(api_key_id, window_start) DO UPDATE SET requests = requests + 1
           RETURNING requests`
        ).bind(keyId, windowStart).first();
        count = Number(row?.requests || 0);
      } catch (err) {
        if (/no such table:\s*api_key_rate_windows/i.test(String(err?.message || err))) {
          markSchemaMissing("rateWindows");
          return null;
        }
        if (recordD1Failure(c.env, err) && supabaseCredentials(c.env)) {
          await drainStandbyTasks();
          count = Number(await supabaseRpc(c.env, "gateway_rate_window_hit", { p_key_id: keyId, p_window_start: windowStart }, { standby: true }) || 0);
        } else {
          throw err;
        }
      }
    }
  } catch (err) {
    console.error("Rate limit check failed", err);
    c.header("Retry-After", "5");
    return json(c, {
      error: {
        message: "Rate limit check is temporarily unavailable",
        type: "server_error",
        code: "rate_limit_unavailable",
        hint: "Retry shortly; if it persists, ask the gateway operator to verify the gateway database."
      }
    }, 503);
  }
  if (count <= rpm) return null;
  const retryAfter = 60 - Math.floor(Date.now() / 1e3 % 60);
  c.header("Retry-After", String(retryAfter));
  return json(c, {
    error: {
      message: `Rate limit exceeded: ${rpm} requests per minute`,
      type: "rate_limit_exceeded",
      code: "rate_limit_exceeded",
      hint: "Wait for the number of seconds in Retry-After, then retry, or ask the gateway operator to raise this key's rate limit."
    }
  }, 429);
}
__name(checkRateLimit, "checkRateLimit");
function waitUntil(c, promise) {
  const task = Promise.resolve(promise).catch((err) => console.error("Background task failed", err));
  try {
    c.executionCtx.waitUntil(task);
  } catch {
  }
  return task;
}
__name(waitUntil, "waitUntil");
function queueLog(c, keyId, model, status, duration, usage, ip, errorInfo = null, path = "/v1/chat/completions") {
  const client = detectClientInfo(c);
  return waitUntil(c, logRequest(c.env, keyId, model, status, duration, usage, ip, errorInfo, path, client).then((summary) => notifyRequestLogged(c.env, keyId, summary)));
}
__name(queueLog, "queueLog");
function realtimeStub(env) {
  if (!env || !env.REALTIME) return null;
  try {
    return env.REALTIME.get(env.REALTIME.idFromName("global"));
  } catch {
    return null;
  }
}
__name(realtimeStub, "realtimeStub");
async function notifyRealtime(env, keyId, message) {
  const stub = realtimeStub(env);
  if (!stub) return;
  try {
    await stub.fetch("https://realtime.internal/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyId: keyId || null, message })
    });
  } catch (err) {
    console.error("Realtime notify failed", err);
  }
}
__name(notifyRealtime, "notifyRealtime");
async function notifyRequestLogged(env, keyId, summary = null) {
  const summaryIsFinal = Boolean(summary && Number(summary.status || 0) !== 499);
  if (summaryIsFinal) {
    statusCacheGeneration++;
    const ttlMs = cacheTtlMs(env, "STATUS_CACHE_TTL_MS", DEFAULT_STATUS_CACHE_TTL_MS);
    if (ttlMs > 0) {
      const existingAt = statusCache && statusCache.provider ? statusCache.provider.last_request_at : "";
      if (!existingAt || String(summary.created_at || "") >= String(existingAt)) {
        statusCache = { provider: statusProviderFromLatest(summary), expiresAt: Date.now() + ttlMs };
      }
    } else {
      statusCache = null;
    }
  } else if (!summary) {
    statusCacheGeneration++;
    statusCache = null;
  }
  const stub = realtimeStub(env);
  if (!stub) return;
  try {
    await stub.fetch("https://realtime.internal/request-logged", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyId: keyId || null, latest: summaryIsFinal ? summary : null })
    });
  } catch (err) {
    console.error("Realtime notify failed", err);
  }
}
__name(notifyRequestLogged, "notifyRequestLogged");
async function notifyAdminChanged(env) {
  await notifyRealtime(env, null, { type: "admin" });
}
__name(notifyAdminChanged, "notifyAdminChanged");
function diagnosticText(value, max = 500) {
  const cleaned = String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return cleaned ? cleaned.slice(0, max) : null;
}
__name(diagnosticText, "diagnosticText");
function upstreamErrorHint(status, code, message) {
  const s = Number(status) || 0;
  const codeText = String(code || "").toLowerCase();
  const text = `${codeText} ${String(message || "").toLowerCase()}`;
  if (codeText === "client_cancelled" || s === 499) {
    return "The client disconnected before the gateway finished streaming the reply. No action is needed unless this happens frequently.";
  }
  if (codeText === "upstream_timeout" || s === 408 || s === 504) {
    return "The upstream provider timed out or the stream stalled. Retry in a moment; if it persists, ask the gateway operator to check the provider.";
  }
  if (codeText === "upstream_connection_failed") {
    return "The gateway could not connect to the upstream provider. Retry shortly; if it persists, ask the gateway operator to check the provider base URL and provider status.";
  }
  if (codeText === "upstream_read_failed") {
    return "The gateway lost the upstream provider response (connection dropped or stalled mid-reply). Retry shortly; if it persists, ask the gateway operator.";
  }
  if (codeText === "upstream_response_too_large") {
    return "The upstream provider response exceeded the gateway size limit. Retry with a shorter response or enable streaming.";
  }
  if (s === 402 || /insufficient.*(balance|quota)|payment required|insufficient_balance|billing/.test(text)) {
    return "The upstream provider account has insufficient balance or billing is inactive. Ask the gateway operator to top up the provider account.";
  }
  if (s === 401 || s === 403) {
    return "The upstream provider rejected the gateway's provider API key or permissions. Ask the gateway operator to check the provider key.";
  }
  if (s === 404) {
    return "The provider could not find the requested model or endpoint. Check the model ID and provider base URL.";
  }
  if (s === 413) {
    return "The upstream provider rejected the request as too large. Shorten the conversation or reduce attachments.";
  }
  if (s === 429) {
    return "The upstream provider is rate-limiting requests. Wait a moment and retry, or ask the gateway operator to review provider limits.";
  }
  if (s === 503 || /maintenance|overloaded|temporarily unavailable|service unavailable/.test(text)) {
    return "The upstream provider is unavailable or under maintenance. Retry later; if it persists, ask the gateway operator to check provider status.";
  }
  if (s === 400 || s === 422) {
    return "The upstream provider rejected the request. Check the model ID and request parameters; if it persists, ask the gateway operator.";
  }
  if (s >= 300 && s < 400) {
    return "The upstream provider returned a redirect, which the gateway does not follow. Ask the gateway operator to set the provider base URL to the final endpoint.";
  }
  if (s >= 500) {
    return "The upstream provider returned a server error. Retry in a moment; if it persists, ask the gateway operator to check provider status.";
  }
  return "The upstream provider rejected the request. Check the error message and retry.";
}
__name(upstreamErrorHint, "upstreamErrorHint");
function decorateLogRow(row, keyNames) {
  if (!row || typeof row !== "object") return row;
  const status = Number(row.status || 0);
  const clientName = row.client_name ? normalizeClientName(row.client_name, row.user_agent || "") : row.client_name ?? null;
  const userName = row.user_name || (row.api_key_id != null && keyNames ? keyNames.get(String(row.api_key_id)) : null) || null;
  return {
    ...row,
    client_name: clientName,
    device_name: row.device_name || parseDeviceName(row.user_agent),
    user_name: userName,
    hint: status >= 400 ? upstreamErrorHint(status, row.error_code, row.error_message || "") : null
  };
}
__name(decorateLogRow, "decorateLogRow");
function errorDiagnosticsFromResponse(errorResponse) {
  const raw2 = errorResponse && errorResponse.error;
  const error = raw2 && typeof raw2 === "object" && !Array.isArray(raw2) ? raw2 : {};
  return {
    message: diagnosticText(typeof raw2 === "string" ? raw2 : error.message, 500),
    code: diagnosticText(error.code, 120),
    type: diagnosticText(error.type, 120) || "upstream_error"
  };
}
__name(errorDiagnosticsFromResponse, "errorDiagnosticsFromResponse");
function isPrivateIpv4(a, b, c, d) {
  if (a === 127 || a === 0 || a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  if (a === 198 && (b === 18 || b === 19 || b === 51)) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a >= 224) return true;
  return false;
}
__name(isPrivateIpv4, "isPrivateIpv4");
function expandIpv6(v6) {
  const zone = v6.indexOf("%");
  if (zone !== -1) v6 = v6.slice(0, zone);
  const halves = v6.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  if (halves.length === 1 && head.length !== 8) return null;
  const missing = 8 - head.length - tail.length;
  if (halves.length === 2 && missing < 0) return null;
  const groups = halves.length === 2 ? [...head, ...new Array(missing).fill("0"), ...tail] : head;
  if (groups.length !== 8) return null;
  const bytes = [];
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null;
    const n = parseInt(group, 16);
    bytes.push(n >> 8, n & 255);
  }
  return bytes;
}
__name(expandIpv6, "expandIpv6");
function isPrivateHostname(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    const parts = host.split(".").map(Number);
    if (parts.some((part) => part > 255)) return true;
    if (host === "127.0.0.1") return false;
    return isPrivateIpv4(parts[0], parts[1], parts[2], parts[3]);
  }
  if (host.startsWith("[") && host.endsWith("]")) {
    const v6 = host.slice(1, -1);
    const bytes = expandIpv6(v6);
    if (!bytes) return true;
    const last4Private = /* @__PURE__ */ __name(() => isPrivateIpv4(bytes[12], bytes[13], bytes[14], bytes[15]), "last4Private");
    if (bytes.slice(0, 15).every((b) => b === 0) && bytes[15] <= 1) return true;
    if (bytes.slice(0, 10).every((b) => b === 0) && bytes[10] === 255 && bytes[11] === 255) return last4Private();
    if (bytes.slice(0, 8).every((b) => b === 0) && bytes[8] === 255 && bytes[9] === 255 && bytes[10] === 0 && bytes[11] === 0) return last4Private();
    if (bytes.slice(0, 12).every((b) => b === 0)) return true;
    if ((bytes[0] & 254) === 252) return true;
    if (bytes[0] === 254 && (bytes[1] & 192) !== 0) return true;
    if (bytes[0] === 255) return true;
    if (bytes[0] === 0 && bytes[1] === 100 && bytes[2] === 255 && bytes[3] === 155) return true;
    if (bytes[0] === 32 && bytes[1] === 2) return isPrivateIpv4(bytes[2], bytes[3], bytes[4], bytes[5]);
    if (bytes[0] === 32 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0) return true;
    if (bytes[0] === 1 && bytes[1] === 0 && bytes.slice(2, 8).every((b) => b === 0)) return true;
    return false;
  }
  return false;
}
__name(isPrivateHostname, "isPrivateHostname");
function validateBaseUrl(value) {
  if (typeof value !== "string") return { ok: false, error: "Invalid base URL" };
  const raw2 = value.trim();
  if (!raw2 || raw2.length > 2048 || /[\u0000-\u001f\u007f]/.test(raw2)) return { ok: false, error: "Invalid base URL" };
  let parsed;
  try {
    parsed = new URL(raw2);
  } catch {
    return { ok: false, error: "Invalid base URL" };
  }
  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLocal)) return { ok: false, error: "Provider URL must use HTTPS" };
  if (parsed.username || parsed.password) return { ok: false, error: "Provider URL must not include credentials" };
  if (parsed.search || parsed.hash) return { ok: false, error: "Provider URL must not include a query string or hash" };
  if (!isLocal && isPrivateHostname(hostname)) return { ok: false, error: "Provider URL host is not allowed" };
  return { ok: true };
}
__name(validateBaseUrl, "validateBaseUrl");
function normalizeUpstreamError(status, errorText, contentType = "") {
  const text = String(errorText || "").trim();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
  }
  const error = {};
  const pickField = /* @__PURE__ */ __name((source, field, max) => {
    if (!source || typeof source !== "object") return null;
    const value = source[field];
    if (typeof value !== "string" && typeof value !== "number") return null;
    return diagnosticText(value, max);
  }, "pickField");
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    let source = null;
    if (typeof parsed.error === "string") {
      error.message = diagnosticText(parsed.error, 2e3);
    } else if (parsed.error && typeof parsed.error === "object" && !Array.isArray(parsed.error)) {
      source = parsed.error;
    } else if (typeof parsed.message === "string") {
      source = parsed;
    }
    const message = pickField(source, "message", 2e3);
    if (message) error.message = message;
    error.type = pickField(source, "type", 120) || "upstream_error";
    error.code = pickField(source, "code", 120) || `upstream_${status}`;
    const param = pickField(source, "param", 200);
    if (param) error.param = param;
    const hint = pickField(source, "hint", 500);
    if (hint) error.hint = hint;
  } else {
    const isPlain = /^text\/plain\b/i.test(contentType) || !contentType;
    const isHtml = /html/i.test(contentType) || /^<!doctype|^<html/i.test(text);
    const message = !isHtml && ((isPlain || text.length <= 500) && text) ? text.slice(0, 4e3) : `Upstream provider returned ${status}`;
    error.message = message;
    error.type = "upstream_error";
    error.code = `upstream_${status}`;
  }
  error.message = diagnosticText(error.message, 2e3) || `Upstream provider returned ${status}`;
  if (!error.hint) error.hint = upstreamErrorHint(status, error.code, error.message);
  return { error };
}
__name(normalizeUpstreamError, "normalizeUpstreamError");
function safeUpstreamHeaders(headers) {
  const out = new Headers();
  for (const key of ["content-type", "cache-control", "x-request-id"]) {
    const value = headers.get(key);
    if (value) out.set(key, value);
  }
  out.set("Cache-Control", "no-store");
  return out;
}
__name(safeUpstreamHeaders, "safeUpstreamHeaders");
function createSseUsageParser() {
  const decoder = new TextDecoder();
  let buffer = "";
  let dataLines = [];
  let dataChars = 0;
  let usage = null;
  let sawDone = false;
  const reset = /* @__PURE__ */ __name(() => {
    buffer = "";
    dataLines = [];
    dataChars = 0;
  }, "reset");
  const processEvent = /* @__PURE__ */ __name(() => {
    if (!dataLines.length) return;
    const data = dataLines.join("\n");
    dataLines = [];
    dataChars = 0;
    if (!data) return;
    if (data === "[DONE]") {
      sawDone = true;
      return;
    }
    if (data.indexOf('"usage"') === -1) return;
    try {
      const payload = JSON.parse(data);
      if (payload && payload.usage && typeof payload.usage === "object") usage = payload.usage;
    } catch {
    }
  }, "processEvent");
  const processLine = /* @__PURE__ */ __name((line) => {
    if (line.endsWith("\r")) line = line.slice(0, -1);
    if (line === "") {
      processEvent();
      return;
    }
    if (line.startsWith(":")) return;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") {
      dataLines.push(value);
      dataChars += value.length;
      if (dataChars > MAX_SSE_BUFFER_CHARS) {
        dataLines = [];
        dataChars = 0;
      }
    }
  }, "processLine");
  return {
    push(chunk) {
      buffer += decoder.decode(chunk, { stream: true });
      let start = 0;
      let newline;
      while ((newline = buffer.indexOf("\n", start)) !== -1) {
        processLine(buffer.slice(start, newline));
        start = newline + 1;
      }
      if (start > 0) buffer = buffer.slice(start);
      if (buffer.length > MAX_SSE_BUFFER_CHARS) reset();
    },
    end() {
      if (buffer.length <= MAX_SSE_BUFFER_CHARS) {
        buffer += decoder.decode();
        if (buffer) {
          processLine(buffer);
          buffer = "";
        }
        processEvent();
      }
      return usage;
    },
    completed() {
      return sawDone;
    }
  };
}
__name(createSseUsageParser, "createSseUsageParser");
function toTokenCount(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}
__name(toTokenCount, "toTokenCount");
function getClientIp(c) {
  const cfIp = c.req.header("CF-Connecting-IP");
  const forwarded = c.req.header("X-Forwarded-For");
  const realIp = c.req.header("X-Real-IP");
  const raw2 = cfIp || (forwarded ? forwarded.split(",")[0] : "") || realIp || "";
  const ip = raw2.trim().slice(0, 64);
  return ip || null;
}
__name(getClientIp, "getClientIp");
function sanitizeClientText(value, max = 300) {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
__name(sanitizeClientText, "sanitizeClientText");
var CLIENT_RULES = [
  [/claude[-_ ]?code|claude-cli|claude_cli\//i, "Claude Code"],
  [/codex[_-]?cli|codex_cli_rs|openai-codex/i, "Codex CLI"],
  [/opencode/i, "OpenCode"],
  [/cursor/i, "Cursor"],
  [/windsurf|codeium/i, "Windsurf"],
  [/roo[-_ ]?code|roocode/i, "Roo Code"],
  [/kilo[-_ ]?code|kilocode/i, "Kilo Code"],
  [/cline/i, "Cline"],
  [/continue\.dev|continue\//i, "Continue"],
  [/aider/i, "Aider"],
  [/cherry\s*studio|cherrystudio/i, "Cherry Studio"],
  [/chatbox/i, "Chatbox"],
  [/lm\s*studio|lmstudio/i, "LM Studio"],
  [/open[-_ ]?webui/i, "Open WebUI"],
  [/librechat/i, "LibreChat"],
  [/lobe[-_ ]?chat|lobechat/i, "LobeChat"],
  [/postmanruntime|postman/i, "Postman"],
  [/insomnia/i, "Insomnia"],
  [/litellm/i, "LiteLLM"],
  [/vercel.*ai|ai-sdk/i, "Vercel AI SDK"],
  [/anthropic\/python|anthropic-sdk-python/i, "Anthropic Python SDK"],
  [/anthropic\/js|anthropic-sdk-typescript|@anthropic-ai\/sdk/i, "Anthropic JS SDK"],
  [/anthropic\/go|anthropic-sdk-go/i, "Anthropic Go SDK"],
  [/openai\/python|openai-python/i, "OpenAI Python SDK"],
  [/openai\/js|openai-node|openai-js/i, "OpenAI Node SDK"],
  [/openai\/dotnet|openai-dotnet/i, "OpenAI .NET SDK"],
  [/openai\/java|openai-java/i, "OpenAI Java SDK"],
  [/python-requests/i, "Python requests"],
  [/httpx/i, "Python httpx"],
  [/aiohttp/i, "Python aiohttp"],
  [/python-urllib|python\//i, "Python"],
  [/undici|node-fetch|axios|node\//i, "Node.js"],
  [/okhttp/i, "OkHttp"],
  [/go-http-client/i, "Go HTTP client"],
  [/curl\//i, "curl"],
  [/wget\//i, "Wget"],
  [/powershell|invoke-webrequest/i, "PowerShell"],
  [/mozilla\/|chrome\/|safari\/|firefox\/|edg\//i, "Browser"]
];
var GENERIC_CLIENT_NAMES = /* @__PURE__ */ new Set(["cli", "client", "app", "api", "web", "desktop", "browser", "terminal", "shell", "agent", "sdk", "user", "unknown", "default"]);
function matchClientRule(text) {
  const haystack = String(text || "");
  for (const [pattern, label] of CLIENT_RULES) {
    if (pattern.test(haystack)) return label;
  }
  return "";
}
__name(matchClientRule, "matchClientRule");
function normalizeClientName(name, userAgent = "") {
  const clean = sanitizeClientText(name, 60);
  if (!clean) return null;
  if (GENERIC_CLIENT_NAMES.has(clean.toLowerCase())) {
    const uaLabel = matchClientRule(userAgent || "");
    if (uaLabel) return uaLabel;
  }
  return clean;
}
__name(normalizeClientName, "normalizeClientName");
var DEVICE_NAME_CACHE_MAX = 256;
var deviceNameCache = /* @__PURE__ */ new Map();
function parseDeviceName(userAgent) {
  const ua = sanitizeClientText(userAgent, 300);
  if (!ua) return "Unknown device";
  const cached = deviceNameCache.get(ua);
  if (cached !== undefined) return cached;
  let os = "";
  if (/Windows/i.test(ua)) os = "Windows";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone/i.test(ua)) os = "iPhone";
  else if (/iPad/i.test(ua)) os = "iPad";
  else if (/Macintosh|Mac OS X/i.test(ua)) os = "macOS";
  else if (/CrOS/i.test(ua)) os = "ChromeOS";
  else if (/Linux|X11/i.test(ua)) os = "Linux";
  let app = "";
  if (/Edg\//i.test(ua)) app = "Edge";
  else if (/OPR\//i.test(ua)) app = "Opera";
  else if (/SamsungBrowser/i.test(ua)) app = "Samsung Internet";
  else if (/Firefox\/|FxiOS\//i.test(ua)) app = "Firefox";
  else if (/Chrome\/|CriOS\//i.test(ua)) app = "Chrome";
  else if (/Version\/[\d.]+.*Safari\//i.test(ua)) app = "Safari";
  else if (/opencode/i.test(ua)) app = "OpenCode";
  else if (/claude[-_ ]?code|claude-cli/i.test(ua)) app = "Claude Code";
  else if (/codex/i.test(ua)) app = "Codex CLI";
  else if (/cursor/i.test(ua)) app = "Cursor";
  else if (/curl\//i.test(ua)) app = "curl";
  else if (/wget\//i.test(ua)) app = "Wget";
  else if (/postmanruntime/i.test(ua)) app = "Postman";
  else if (/python-requests/i.test(ua)) app = "Python requests";
  else if (/httpx|aiohttp/i.test(ua)) app = "Python HTTP client";
  else if (/okhttp/i.test(ua)) app = "OkHttp";
  else if (/go-http-client/i.test(ua)) app = "Go HTTP client";
  else if (/undici|node-fetch|axios|node\//i.test(ua)) app = "Node.js";
  else {
    const token = ua.split(/[\s/]+/)[0];
    app = sanitizeClientText(token, 40) || "";
  }
  const isTablet = /iPad|Tablet/i.test(ua);
  const isPhone = !isTablet && /Mobi|Android|iPhone/i.test(ua);
  let result;
  if (app && os) {
    if (os === "Android") result = `${app} on Android ${isTablet ? "tablet" : "phone"}`;
    else result = `${app} on ${os}`;
  } else if (app) {
    if (/desktop/i.test(ua)) result = `${app} desktop app`;
    else if (/cli|curl|wget/i.test(`${app} ${ua}`)) result = `${app} CLI`;
    else result = `${app} client`;
  } else if (os) {
    result = `${os} ${isTablet ? "tablet" : isPhone ? "phone" : "device"}`;
  } else {
    result = "Unknown device";
  }
  if (deviceNameCache.size >= DEVICE_NAME_CACHE_MAX) {
    const oldest = deviceNameCache.keys().next().value;
    if (oldest !== void 0) deviceNameCache.delete(oldest);
  }
  deviceNameCache.set(ua, result);
  return result;
}
__name(parseDeviceName, "parseDeviceName");
function keyNameMap(keys) {
  const map = /* @__PURE__ */ new Map();
  for (const key of Array.isArray(keys) ? keys : []) {
    if (key && key.id != null) map.set(String(key.id), key.name || "Unnamed key");
  }
  return map;
}
__name(keyNameMap, "keyNameMap");
var CLIENT_INFO_CACHE_MAX = 256;
var clientInfoCache = /* @__PURE__ */ new Map();
function detectClientInfo(c) {
  const ua = sanitizeClientText(c.req.header("User-Agent"), 300) || null;
  const explicit = sanitizeClientText(c.req.header("X-Gateway-Client") || c.req.header("X-App") || c.req.header("X-Client-Name"), 60);
  const originator = sanitizeClientText(c.req.header("Originator") || c.req.header("X-Originator") || c.req.header("X-Title"), 160);
  const referer = sanitizeClientText(c.req.header("Referer") || c.req.header("Origin"), 300);
  const cacheKey = `${ua || ""}\u0000${explicit}\u0000${originator}\u0000${referer}`;
  const cached = clientInfoCache.get(cacheKey);
  if (cached) return cached;
  const explicitRule = explicit ? matchClientRule(explicit) : "";
  const uaRule = matchClientRule(`${originator} ${ua || ""}`);
  let clientName = "";
  if (explicitRule) clientName = explicitRule;
  else if (explicit && !GENERIC_CLIENT_NAMES.has(explicit.toLowerCase())) clientName = explicit;
  else if (uaRule) clientName = uaRule;
  if (!clientName && referer) {
    try {
      const refUrl = new URL(referer);
      const refPath = refUrl.pathname || "/";
      if (refPath === "/chat" || refPath.startsWith("/chat/")) clientName = "Chat Agent";
      else if (refPath === "/checkkey" || refPath.startsWith("/checkkey/")) clientName = "Check key";
      else if (refPath === "/admin" || refPath.startsWith("/admin/")) clientName = "Admin dashboard";
      else clientName = `Web \xB7 ${refUrl.hostname}`;
    } catch {
    }
  }
  if (!clientName) {
    if (!ua) clientName = "Unknown";
    else {
      const token = ua.split(/[\s/]+/)[0];
      clientName = sanitizeClientText(token, 40) || "Unknown";
    }
  }
  const result = Object.freeze({ client_name: sanitizeClientText(clientName, 60) || "Unknown", user_agent: ua });
  if (clientInfoCache.size >= CLIENT_INFO_CACHE_MAX) {
    const oldest = clientInfoCache.keys().next().value;
    if (oldest !== void 0) clientInfoCache.delete(oldest);
  }
  clientInfoCache.set(cacheKey, result);
  return result;
}
__name(detectClientInfo, "detectClientInfo");
async function logRequest(env, keyId, model, status, duration, usage, ip = null, errorInfo = null, path = "/v1/chat/completions", client = null) {
  let fallbackArgs = null;
  try {
    syncCacheScope(env);
    const db = env.DB;
    const requestPath = typeof path === "string" && path.startsWith("/v1/") ? path.slice(0, 64) : "/v1/chat/completions";
    const promptTokens = toTokenCount(usage?.prompt_tokens);
    const completionTokens = toTokenCount(usage?.completion_tokens);
    const totalTokens = toTokenCount(usage?.total_tokens) || promptTokens + completionTokens;
    const errorMessage = diagnosticText(errorInfo?.message, 500);
    const errorCode = diagnosticText(errorInfo?.code, 120);
    const errorType = diagnosticText(errorInfo?.type, 120);
    const clientName = sanitizeClientText(client?.client_name, 60) || null;
    const userAgent = sanitizeClientText(client?.user_agent, 300) || null;
    const period = (/* @__PURE__ */ new Date()).toISOString().slice(0, 7);
    const id = crypto.randomUUID();
    const createdAt = now();
    const writeUsage = /* @__PURE__ */ __name(() => db.prepare(
      `UPDATE api_keys SET
        tokens_used_month = CASE WHEN usage_period = ? THEN COALESCE(tokens_used_month, 0) + ? ELSE ? END,
        usage_period = ?
       WHERE id = ?`
    ).bind(period, totalTokens, totalTokens, period, keyId), "writeUsage");
    const logArgs = buildGatewayLogRpcArgs({
      id,
      keyId,
      model,
      requestPath,
      status,
      duration,
      promptTokens,
      completionTokens,
      totalTokens,
      ip,
      createdAt,
      errorMessage,
      errorCode,
      errorType,
      clientName,
      userAgent,
      period
    });
    fallbackArgs = logArgs;
    const sbEnabled = Boolean(supabaseConfig(env));
    let withUsage = totalTokens > 0 && (sbEnabled || schemaSupported("keyLimits"));
    if (sbEnabled) {
      await supabaseRpc(env, "gateway_log_request", logArgs);
      usageCache.delete(String(keyId));
      if (withUsage) applyCachedUsage(keyId, period, totalTokens);
      return { status: Number(status) || 0, error_code: errorCode, created_at: createdAt };
    }
    const writeLog = /* @__PURE__ */ __name((withDiagnostics2, withClient2) => {
      const cols = ["id", "api_key_id", "model", "method", "path", "status", "duration_ms", "prompt_tokens", "completion_tokens", "total_tokens", "ip", "created_at"];
      const vals = [id, keyId, model, "POST", requestPath, status, duration, promptTokens, completionTokens, totalTokens, ip, createdAt];
      if (withDiagnostics2) {
        cols.push("error_message", "error_code", "error_type");
        vals.push(errorMessage, errorCode, errorType);
      }
      if (withClient2) {
        cols.push("client_name", "user_agent");
        vals.push(clientName, userAgent);
      }
      return db.prepare(`INSERT INTO request_logs (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).bind(...vals);
    }, "writeLog");
    let withDiagnostics = schemaSupported("logDiagnostics");
    let withClient = Boolean(clientName) && schemaSupported("logClient");
    let logged = false;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const statements = [writeLog(withDiagnostics, withClient)];
        if (withUsage) statements.push(writeUsage());
        await db.batch(statements);
        logged = true;
        break;
      } catch (err) {
        const message = String(err?.message || err);
        if (withClient && LOG_CLIENT_COLUMN_RE.test(message)) {
          markSchemaMissing("logClient");
          withClient = false;
          continue;
        }
        if (withDiagnostics && LOG_DIAGNOSTIC_COLUMN_RE.test(message)) {
          markSchemaMissing("logDiagnostics");
          withDiagnostics = false;
          continue;
        }
        if (withUsage && KEY_LIMIT_COLUMN_RE.test(message)) {
          markSchemaMissing("keyLimits");
          withUsage = false;
          continue;
        }
        throw err;
      }
    }
    usageCache.delete(String(keyId));
    if (!logged) return null;
    if (withUsage) applyCachedUsage(keyId, period, totalTokens);
    if (standbyMirrorConfigured(env)) {
      await mirrorLogToSupabase(env, logArgs);
    }
    return { status: Number(status) || 0, error_code: errorCode, created_at: createdAt };
  } catch (err) {
    if (fallbackArgs && recordD1Failure(env, err) && supabaseCredentials(env)) {
      await drainStandbyTasks();
      try {
        await supabaseRpc(env, "gateway_log_request", fallbackArgs, { standby: true });
        usageCache.delete(String(keyId));
        const tokens = Number(fallbackArgs.p_total_tokens || 0);
        if (tokens > 0) applyCachedUsage(keyId, fallbackArgs.p_period, tokens);
        return {
          status: Number(fallbackArgs.p_status) || 0,
          error_code: fallbackArgs.p_error_code,
          created_at: fallbackArgs.p_created_at
        };
      } catch (fallbackErr) {
        console.error("Failed to log request to Supabase fallback", fallbackErr);
      }
    }
    console.error("Failed to log request", err);
    return null;
  }
}
__name(logRequest, "logRequest");
async function cleanupRateWindows(env) {
  try {
    const cutoff = Math.floor(Date.now() / 6e4) - 120;
    if (supabaseConfig(env)) {
      await supabaseDelete(env, "api_key_rate_windows", { window_start: `lt.${cutoff}` });
    } else {
      try {
        await env.DB.prepare("DELETE FROM api_key_rate_windows WHERE window_start < ?").bind(cutoff).run();
      } catch (err) {
        if (/no such table:\s*api_key_rate_windows/i.test(String(err?.message || err))) return;
        if (recordD1Failure(env, err) && supabaseCredentials(env)) {
          await drainStandbyTasks();
          await supabaseDelete(env, "api_key_rate_windows", { window_start: `lt.${cutoff}` }, { standby: true });
          return;
        }
        throw err;
      }
    }
  } catch (err) {
    if (!/no such table:\s*api_key_rate_windows/i.test(String(err?.message || err))) console.error("Rate-window cleanup failed", err);
  }
}
__name(cleanupRateWindows, "cleanupRateWindows");
function renderErrorPage(status, title, message, c) {
  let origin = "";
  let path = "";
  try {
    const url = new URL(c.req.url);
    origin = url.origin;
    path = url.pathname;
  } catch {
  }
  return errorHtml
    .replace(/\{\{CODE\}\}/g, String(status))
    .replace(/\{\{TITLE\}\}/g, String(title || "Something went wrong"))
    .replace(/\{\{MESSAGE\}\}/g, String(message || ""))
    .replace(/\{\{ORIGIN\}\}/g, origin)
    .replace(/\{\{PATH\}\}/g, path);
}
__name(renderErrorPage, "renderErrorPage");
function wantsHtml(c) {
  const accept = String(c.req.header("Accept") || "");
  if (!accept.includes("text/html")) return false;
  const path = c.req.path;
  if (path === "/v1" || path.startsWith("/v1/")) return false;
  if (path.startsWith("/admin/api")) return false;
  if (path === "/realtime" || path.startsWith("/realtime/")) return false;
  return true;
}
__name(wantsHtml, "wantsHtml");
app.get("/robots.txt", (c) => {
  let origin = "https://llm-cloudflare-gateway.hengk7401.workers.dev";
  try { origin = new URL(c.req.url).origin; } catch {}
  const body = "User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: " + origin + "/sitemap.xml\n";
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=UTF-8", "Cache-Control": "public, max-age=86400" }
  });
});
app.get("/sitemap.xml", (c) => {
  let origin = "https://llm-cloudflare-gateway.hengk7401.workers.dev";
  try { origin = new URL(c.req.url).origin; } catch {}
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const urls = ["", "/docs", "/chat", "/checkkey"].map((p) => "  <url><loc>" + origin + p + "</loc><lastmod>" + today + "</lastmod></url>").join("\n");
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "\n</urlset>\n";
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=UTF-8", "Cache-Control": "public, max-age=86400" }
  });
});
app.notFound((c) => {
  const path = c.req.path;
  if (path === "/v1" || path.startsWith("/v1/")) {
    return json(c, { error: { message: "Not found", type: "invalid_request_error", code: "not_found", hint: "Check the method and path, or call GET /v1 to list available endpoints." } }, 404);
  }
  if (wantsHtml(c)) {
    const page = renderErrorPage(404, "Page not found", "The page you are looking for does not exist, moved, or was never here. Check the URL or head back to a familiar place.", c);
    return new Response(page, { status: 404, headers: { "Content-Type": "text/html; charset=UTF-8", "Cache-Control": PAGE_CACHE_NONE } });
  }
  return json(c, { error: { message: "Not found" } }, 404);
});
app.onError((err, c) => {
  console.error(err);
  if (wantsHtml(c)) {
    const limited = isD1ReadLimitError(err);
    const page = renderErrorPage(
      limited ? 503 : 500,
      limited ? "Service temporarily limited" : "Something went wrong",
      limited
        ? "The gateway is running, but its database quota is exhausted until 00:00 UTC. Please try again later, or check back for the reset."
        : "The gateway hit an unexpected error while handling this request. It has been logged. Please try again in a moment.",
      c
    );
    return new Response(page, { status: limited ? 503 : 500, headers: { "Content-Type": "text/html; charset=UTF-8", "Cache-Control": PAGE_CACHE_NONE } });
  }
  let response;
  if (isD1ReadLimitError(err)) {
    response = c.json({
      error: {
        message: "Cloudflare D1 daily row limit reached. The Worker is running, but database operations are blocked until the quota resets at 00:00 UTC (or upgrade the Cloudflare plan).",
        type: "server_error",
        code: "d1_daily_limit",
        hint: "Wait for the midnight UTC reset or upgrade the Cloudflare plan."
      }
    }, 503);
  } else {
    response = c.json({ error: { message: "Internal server error" } }, 500);
  }
  try {
    applySecurityHeaders(response.headers, c.req.path, c.req.method);
  } catch {
  }
  if (wantsHtml(c)) {
    const page = renderErrorPage(500, "Something went wrong", "The gateway hit an unexpected error while handling this request. It has been logged. Please try again in a moment.", c);
    return new Response(page, { status: 500, headers: { "Content-Type": "text/html; charset=UTF-8", "Cache-Control": PAGE_CACHE_NONE } });
  }
  return response;
});
var REALTIME_MAX_MESSAGE_CHARS = 4096;
async function verifyRealtimeKey(env, token) {
  if (typeof token !== "string" || token.length > 256 || !/^sk-(?:ozollm|ozo|gw)-[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const tokenHash = await sha2562(token);
    let row;
    if (supabaseConfig(env)) {
      const rows = await supabaseSelect(env, "api_keys", {
        select: "id",
        key_hash: `eq.${tokenHash}`,
        revoked_at: "is.null",
        limit: "1"
      });
      row = Array.isArray(rows) ? rows[0] : null;
    } else {
      try {
        row = await env.DB.prepare("SELECT id FROM api_keys WHERE key_hash=? AND revoked_at IS NULL").bind(tokenHash).first();
      } catch (err) {
        if (!recordD1Failure(env, err) || !supabaseCredentials(env)) throw err;
        await drainStandbyTasks();
        const rows = await supabaseSelect(env, "api_keys", {
          select: "id",
          key_hash: `eq.${tokenHash}`,
          revoked_at: "is.null",
          limit: "1"
        }, { standby: true });
        row = Array.isArray(rows) ? rows[0] : null;
      }
    }
    return row && row.id ? row.id : null;
  } catch (err) {
    console.error("Realtime key verification failed", err);
    return null;
  }
}
__name(verifyRealtimeKey, "verifyRealtimeKey");
async function buildRealtimeStatus(env, latest = null) {
  try {
    if (!latest || Number(latest.status || 0) === 499) latest = await loadLatestRequestStatus(env);
    const provider = statusProviderFromLatest(latest);
    return { ok: true, service: "llm-cloudflare-gateway", time: now(), provider };
  } catch (err) {
    console.error("Realtime status build failed", err);
    return null;
  }
}
__name(buildRealtimeStatus, "buildRealtimeStatus");
var RealtimeHub = class extends DurableObject {
  static {
    __name(this, "RealtimeHub");
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/notify" && request.method === "POST") {
      let body = null;
      try {
        body = await request.json();
      } catch {
      }
      const keyId = body && body.keyId ? String(body.keyId) : "";
      let message = body && body.message && typeof body.message === "object" ? body.message : {};
      const sockets = this.ctx.getWebSockets();
      if (!sockets.length) return new Response(JSON.stringify({ ok: true, sent: 0 }), { headers: { "Content-Type": "application/json" } });
      if (!keyId && message.type === "status") {
        const status = await buildRealtimeStatus(this.env);
        if (status) message = { type: "status", data: status };
      }
      const payload = JSON.stringify(message);
      let sent = 0;
      for (const ws of sockets) {
        try {
          if (keyId) {
            const attachment = ws.deserializeAttachment();
            if (!attachment || attachment.keyId !== keyId) continue;
          }
          ws.send(payload);
          sent++;
        } catch {
        }
      }
      return new Response(JSON.stringify({ ok: true, sent }), { headers: { "Content-Type": "application/json" } });
    }
    if (url.pathname === "/request-logged" && request.method === "POST") {
      let body = null;
      try {
        body = await request.json();
      } catch {
      }
      const keyId = body && body.keyId ? String(body.keyId) : "";
      const sockets = this.ctx.getWebSockets();
      if (!sockets.length) return new Response(JSON.stringify({ ok: true, sent: 0 }), { headers: { "Content-Type": "application/json" } });
      let latest = body && body.latest && typeof body.latest === "object" ? body.latest : null;
      if (latest && latest.created_at && this.lastStatusAt && String(latest.created_at) < String(this.lastStatusAt)) latest = null;
      const usagePayload = JSON.stringify({ type: "usage" });
      const status = await buildRealtimeStatus(this.env, latest);
      if (status && status.provider && status.provider.last_request_at) {
        const at = String(status.provider.last_request_at);
        if (!this.lastStatusAt || at > this.lastStatusAt) this.lastStatusAt = at;
      }
      const statusPayload = status ? JSON.stringify({ type: "status", data: status }) : null;
      let sent = 0;
      for (const ws of sockets) {
        try {
          if (statusPayload) {
            ws.send(statusPayload);
            sent++;
          }
          let matchesKey = !keyId;
          if (keyId) {
            const attachment = ws.deserializeAttachment();
            matchesKey = Boolean(attachment && attachment.keyId === keyId);
          }
          if (matchesKey) {
            ws.send(usagePayload);
            sent++;
          }
        } catch {
        }
      }
      return new Response(JSON.stringify({ ok: true, sent }), { headers: { "Content-Type": "application/json" } });
    }
    if (String(request.headers.get("Upgrade") || "").toLowerCase() === "websocket") {
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      this.ctx.acceptWebSocket(server, ["public"]);
      server.serializeAttachment({ keyId: null });
      try {
        server.send(JSON.stringify({ type: "ready" }));
      } catch {
      }
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response("Not found", { status: 404 });
  }
  async webSocketMessage(ws, message) {
    let data = null;
    try {
      const text = typeof message === "string" ? message : new TextDecoder().decode(message);
      if (text.length > REALTIME_MAX_MESSAGE_CHARS) return;
      data = JSON.parse(text);
    } catch {
      return;
    }
    if (!data || typeof data !== "object") return;
    if (data.type === "auth") {
      if (!data.key) {
        ws.serializeAttachment({ keyId: null });
        try {
          ws.send(JSON.stringify({ type: "subscribed", key: false }));
        } catch {
        }
        return;
      }
      const keyId = await verifyRealtimeKey(this.env, data.key);
      ws.serializeAttachment({ keyId });
      try {
        ws.send(JSON.stringify(keyId ? { type: "subscribed", key: true } : { type: "auth_error" }));
      } catch {
      }
      return;
    }
    if (data.type === "ping") {
      try {
        ws.send(JSON.stringify({ type: "pong", time: (/* @__PURE__ */ new Date()).toISOString() }));
      } catch {
      }
    }
  }
  async webSocketClose(ws, code, reason) {
    try {
      ws.close(code >= 1e3 && code < 5e3 && code !== 1006 ? code : 1e3, reason || "");
    } catch {
    }
  }
  async webSocketError(ws) {
    try {
      ws.close(1011, "WebSocket error");
    } catch {
    }
  }
};
__name(RealtimeHub, "RealtimeHub");
async function fetchWithFailover(request, env, ctx) {
  if (isD1FailoverActive(env)) {
    try {
      await maybeRecoverD1(env);
      if (d1RecoveryPending) await d1RecoveryPending;
    } catch (err) {
      console.error("D1 recovery check failed", err);
    }
  }
  if (!isD1FailoverActive(env)) {
    try {
      await ensureBackendSwitchMigration(env);
    } catch (err) {
      console.error("Backend switch migration check failed", err);
    }
  }
  if (standbyMirrorEnabled(env)) scheduleStandbyCoreSync(env, ctx);
  const autoStandby = databaseBackendOverride(env) === "auto" && Boolean(supabaseCredentials(env));
  if (!autoStandby || d1Failover.active) {
    if (d1Failover.active) await drainStandbyTasks();
    return await app.fetch(request, env, ctx);
  }
  let retryRequest = null;
  try {
    retryRequest = request.clone();
  } catch {
  }
  const state = { failed: false, wrote: false };
  const wrappedEnv = wrapEnvWithD1Tracker(env, state);
  let response;
  try {
    response = await app.fetch(request, wrappedEnv, ctx);
  } catch (err) {
    if (retryRequest && !state.wrote && recordD1Failure(env, err) && isD1FailoverActive(env)) {
      await completeFailoverSwitch(env);
      return await app.fetch(retryRequest, env, ctx);
    }
    throw err;
  }
  if (retryRequest && state.failed && !state.wrote && response && response.status >= 500 && isD1FailoverActive(env)) {
    try {
      await response.body?.cancel();
    } catch {
    }
    await completeFailoverSwitch(env);
    return await app.fetch(retryRequest, env, ctx);
  }
  return response;
}
__name(fetchWithFailover, "fetchWithFailover");
var index_default = {
  fetch: /* @__PURE__ */ __name(async (request, env, ctx) => {
    const url = new URL(request.url);
    if (url.pathname === "/realtime") {
      if (String(request.headers.get("Upgrade") || "").toLowerCase() !== "websocket") {
        return new Response(JSON.stringify({ error: { message: "WebSocket upgrade required", type: "invalid_request_error", code: "upgrade_required" } }), {
          status: 426,
          headers: { "Content-Type": "application/json; charset=UTF-8", "Cache-Control": "no-store" }
        });
      }
      const stub = realtimeStub(env);
      if (!stub) return new Response("Realtime unavailable", { status: 503 });
      return stub.fetch(request);
    }
    return fetchWithFailover(request, env, ctx);
  }, "fetch"),
  scheduled: /* @__PURE__ */ __name((event, env, ctx) => {
    ctx.waitUntil((async () => {
      try {
        await maybeRecoverD1(env);
      } catch (err) {
        console.error("D1 recovery check failed", err);
      }
      try {
        await cleanupRateWindows(env);
      } catch (err) {
        console.error("Scheduled cleanup failed", err);
      }
      scheduleStandbyCoreSync(env, ctx);
    })());
  }, "scheduled")
};
export {
  RealtimeHub,
  index_default as default
};
//# sourceMappingURL=index.js.map
