/* docs script 1 */
(function(){
  'use strict';
  /* ---------- Khmer (ខ្មែរ) translation layer ---------- */
  var originUrl = /^https?:$/.test(location.protocol) ? location.origin : 'https://llm-cloudflare-gateway.hengk7401.workers.dev';
  function fill(s){
    return String(s).replace(/\{\{BASE_URL\}\}/g, originUrl + '/v1').replace(/\{\{ORIGIN\}\}/g, originUrl);
  }
  var KM = {
    'top.tag': 'ឯកសារ API',
    'nav.home': 'ទំព័រដើម',
    'nav.trouble': 'ដោះស្រាយបញ្ហា',
    'nav.quick': 'ចាប់ផ្ដើមរហ័ស',
    'nav.chatagent': 'Chat Agent',
    'nav.docs': 'ឯកសារ',
    'nav.checkkey': 'ពិនិត្យ key',
    'code.scroll': 'រំកិល →',
    'side.filter': 'ត្រងផ្នែក…',
    'side.menu': 'មាតិកា',
    'side.empty': 'គ្មានផ្នែកដែលត្រូវនឹងការត្រងរបស់អ្នក។',
    'side.g1': 'ចាប់ផ្ដើម',
    'side.g2': 'ឯកសារយោង',
    'side.g3': 'មគ្គុទ្ទេសក៍',
    'nav.overview': 'ទិដ្ឋភាពទូទៅ',
    'nav.quickstart': 'ចាប់ផ្ដើមរហ័ស',
    'nav.endpoints': 'ចុងក្រោយ API',
    'nav.chat': 'Chat completions',
    'nav.messages': 'Anthropic Messages',
    'nav.models': 'ម៉ូដែល',
    'nav.usage': 'ការប្រើប្រាស់',
    'nav.fetch': 'ឧបករណ៍អានទំព័រ',
    'nav.health': 'ស្ថានភាព',
    'nav.errors': 'កំហុស និងដែនកំណត់',
    'nav.privacy': 'ភាពឯកជន និងទិន្នន័យ',
    'sec.overview': 'ទិដ្ឋភាពទូទៅ',
    'lead.overview': 'ផ្លូវកាត់ chat completions ដែលត្រូវគ្នានឹង OpenAI សម្រាប់ SDK, កម្មវិធី ឬ agent ណាមួយ។',
    'ui.baseurl': 'Base URL',
    'ui.copybase': 'ចម្លង Base URL',
    'note.overview': 'រក្សាទុក <code>/v1</code> នៅចុងអាសយដ្ឋាន។ ផ្ញើ key របស់អ្នកជាមួយគ្រប់សំណើ៖ <code>Authorization: Bearer sk-ozollm-...</code>។',
    'card.openai.h3': 'ត្រូវនឹង OpenAI',
    'card.openai.p': 'ចង្អុល SDK, កម្មវិធីជជែក ឬ agent ណាមួយទៅ <code>/v1</code> ដោយរក្សាទម្រង់សំណើ សារ និងឧបករណ៍ដូចដើម។ Claude Code CLI និង Puku CLI ភ្ជាប់ដោយផ្ទាល់តាមចុងក្រោយ <code>/v1/messages</code> ដែលត្រូវគ្នានឹង Anthropic។ OpenAI Codex CLI, Gemini CLI និង Antigravity CLI ភ្ជាប់តាម bridge ក្នុងមគ្គុទ្ទេសក៍របស់វាមួយម្នាក់ៗ។',
    'card.stream.h3': 'Streaming រួមបញ្ចូល sẵn',
    'card.stream.p': 'កំណត់ <code>stream: true</code> ដើម្បីទទួល Server-Sent Events បញ្ជូនដោយផ្ទាល់ពីដើមដល់ចុង រួមទាំងសញ្ញា <code>data: [DONE]</code> ចុងក្រោយ ជាមួយ buffer មានដែនកំណត់ និងការរកឃើញ stream គាំង។',
    'card.perkey.h3': 'ការគ្រប់គ្រងតាម key ម្នាក់ៗ',
    'card.perkey.p': 'key អតិថិជនម្នាក់ៗអាចមានដែនកំណត់សំណើក្នុងមួយនាទី និងថវិជ្ជា token ប្រចាំខែផ្ទាល់ខ្លួន ដែលបង្ខំនៅផ្លូវកាត់។ key ម្នាក់ៗឃើញតែស្ថិតិប្រើប្រាស់របស់ខ្លួន និងសំណើថ្មីបំផុត 50។',
    'card.privacy.h3': 'មិនរក្សាទុក prompt',
    'card.privacy.p': 'ផ្លូវកាត់រក្សាទុកតែទិន្នន័យមេតា និងចំនួន token ប៉ុណ្ណោះ — មិនដែលរក្សាទុក prompt ឬចម្លើយរបស់អ្នកទេ។ មើល <a href="#privacy">ភាពឯកជន និងទិន្នន័យ</a>។',
    'sec.quickstart': 'ចាប់ផ្ដើមរហ័ស',
    'qs.step1': 'ទទួល client key <code>sk-ozollm-...</code> ពីអ្នកគ្រប់គ្រងផ្លូវកាត់។ រក្សាទុកវាឱ្យបានសុវត្ថិភាព — បើបាត់បង់ អ្នកគ្រប់គ្រងអាចបង្ហាញវាឡើងវិញពីផ្ទាំងគ្រប់គ្រង។',
    'qs.step2': 'ប្រើ base URL <code>{{BASE_URL}}</code> និង key នោះក្នុងកម្មវិធីអតិថិជនត្រូវនឹង OpenAI ណាមួយ។ រក្សា <code>/v1</code> នៅចុង ហើយកុំប្រើ <code>/health</code> ជា base URL។',
    'qs.step3': 'ជ្រើសរើស model ID ពី <code>/v1/models</code> ឬទុក <code>model</code> ចោល ដើម្បីប្រើម៉ូដែលលំនាំដើមរបស់ផ្លូវកាត់។',
    'qs.step4': 'ផ្ញើសំណើទៅ <code>POST /v1/chat/completions</code>។',
    'qs.try': 'ចុងក្រោយពេញលេញ៖ <code>{{BASE_URL}}/chat/completions</code>។ សាកល្បង <a href="/chat">Chat Agent</a> ឬ <a href="/checkkey">ពិនិត្យ key</a> ឬដំណើរការ <a href="#opencode">OpenCode</a> / <a href="#claude-code">Claude Code</a> / <a href="#codex">Codex</a> / <a href="#puku-cli">Puku CLI</a> / <a href="#gemini-cli">Gemini CLI</a> / <a href="#antigravity-cli">Antigravity CLI</a>។',
    'sec.endpoints': 'ចុងក្រោយ API',
    'th.method': 'វិធី',
    'th.path': 'ផ្លូវ',
    'th.auth': 'ការផ្ទៀងផ្ទាត់',
    'th.desc': 'ការពិពណ៌នា',
    'th.field': 'វាល',
    'th.notes': 'ចំណាំ',
    'th.status': 'ស្ថានភាព',
    'th.code': 'កូដ / ប្រភេទ',
    'th.meaning': 'អត្ថន័យ និងវិធីដោះស្រាយ',
    'th.data': 'ទិន្នន័យ',
    'th.handling': 'ការដោះស្រាយ',
    'ep.1': 'សូចនាករ API ដែលម៉ាស៊ីនអាចអានបាន៖ ចុងក្រោយ ចំណាំផ្ទៀងផ្ទាត់ និងតំណ',
    'ep.2': 'ការបញ្ចប់ជជែក (JSON ឬ stream SSE)',
    'ep.3': 'ចុងក្រោយត្រូវគ្នានឹង Anthropic Messages សម្រាប់ Claude Code CLI និង Anthropic SDK (JSON ឬ stream SSE, បកប្រែទៅ Chat Completions) — <a href="#messages">លម្អិត</a>',
    'ep.4': 'ប៉ាន់ស្មាន input tokens សម្រាប់សំណើ Anthropic Messages (ប៉ាន់ស្មានក្នុងស្រុក, មិនកត់ត្រា) — <a href="#messages">លម្អិត</a>',
    'ep.5': 'រាយម៉ូដែលដែលផ្លូវកាត់នេះអនុញ្ញាត',
    'ep.6': 'ឈ្មោះហៅក្រៅត្រូវគ្នាសម្រាប់ <code>/v1/models</code>',
    'ep.7': 'ស្ថិតិប្រើប្រាស់ និងសំណើថ្មីបំផុត 50 សម្រាប់ key ដែលហៅ',
    'ep.8': 'អានទំព័រវេប, អត្ថបទ ឬ JSON URL សាធារណៈជាអត្ថបទអានបាន (បិទ host ឯកជន/ខាងក្នុង, មិនកត់ត្រា)',
    'ep.9': 'ការពិនិត្យសុខភាពសាមញ្ញសម្រាប់ការត្រួតពិនិត្យ uptime',
    'ep.10': 'ចំណាំស្ថានភាព provider សាធារណៈផ្អែកលើសំណើចុងក្រោយដែលបានកត់ត្រា',
    'ep.after': 'ផ្លូវ ឬវិធីមិនស្គាល់ក្រោម <code>/v1</code> ត្រឡប់ <code>404</code> ជាទម្រង់ JSON នៃកំហុស។ ទំព័រ HTML ផ្តល់ដោយឡែក៖ <a href="/">ទំព័រដើម</a>, <a href="/docs">ឯកសារ</a>, <a href="/chat">Chat Agent</a>, <a href="/checkkey">ពិនិត្យ key</a> និង <a href="/admin">Admin</a> (សម្រាប់ operator តែប៉ុណ្ណោះ)។',
    'chat.p1': 'ផ្ញើ <code>Authorization: Bearer sk-ozollm-...</code> និង <code>Content-Type: application/json</code>។ តួសំណើត្រូវជាវត្ថុ JSON ដែលមានអារេ <code>messages</code>។',
    'chat.agent': '<strong>Chat Agent</strong> នៅ <a href="/chat">/chat</a> គឺជាកម្មវិធីរុករកសម្រាប់ចុងក្រោយនេះ៖ វាផ្ញើ <code>tools</code> ដំណើរការរង្វិលជុំឧបករណ៍ច្រើនជំហានក្នុងកម្មវិធីរុករក ហើយបង្ហាញគ្រប់ការហៅ និងលទ្ធផលជាដាន <em>Agent steps</em> ព្រមទាំងពេលវេលាជាមួយមួយជំហានៗ។ ការហៅឧបករណ៍ឯករាជ្យក្នុងរង្វិលជុំដូចគ្នាដំណើរការស្របគ្នា ហើយការហៅដូចគ្នាក្នុងវេនដូចគ្នាប្រើលទ្ធផលដែលបាន cache ជំនួសឱ្យការដំណើរការឡើងវិញ។ ឧបករណ៍បញ្ចូលរួមមាន៖ ពេលវេលាតាមតំបន់ IANA, ម៉ាស៊ីនគណនាត្រឹមត្រូវ, ឧបករណ៍អានទំព័រសាធារណៈ (<code>fetch_url</code>, ដំណើរការតាម <a href="#tools-fetch"><code>POST /v1/tools/fetch</code></a>), ការស្វែងរកឯកសារផ្លូវកាត់ (<code>search_docs</code>), ស្ថានភាពផ្លូវកាត់, ម៉ូដែលដែលអនុញ្ញាត និងការប្រើប្រាស់ key។ ចម្លើយបញ្ចប់អាចបង្កើតឡើងវិញ ឬនាំចេញប្រវត្តិទាំងមូលជា Markdown។ <code>tools</code>, <code>tool_choice</code>, <code>tool_calls</code> និងសារ <code>role: "tool"</code> ត្រូវបញ្ជូនបន្តដូចវាល OpenAI ផ្សេងទៀត។ Chat Agent កំណត់ថវិជ្ជា token សម្រាប់ហេតុផល និងចម្លើយកូដវែង។',
    'chat.ui': '<strong>UI របស់ Chat Agent</strong> គឺជាជួរឈរទំព័រពេញលេញ៖ សារ និងដាន agent បំពេញផ្ទាំង ហើយតំបន់សរសេរស្ថិតនៅខាងក្រោម។ បើក <strong>ការកំណត់ Chat</strong> តាមប៊ូតុង sliders នៅរបារកំពូល &mdash; ទីនោះជាកន្លែងបញ្ចូល key, ជ្រើសរើសឬផ្ទុកម៉ូដែលឡើងវិញ, បិទបើកឧបករណ៍ agent និង streaming, ចាប់ផ្ដើមជជែកថ្មី ឬនាំចេញប្រវត្តិសាស្ត្រ ព្រមទាំងគ្រប់គ្រង <em>Context</em> (ខ្ទាស់ ឬដកសារម្នាក់ៗ), <em>Timeline</em> (ចំណុចពិនិត្យ) និង <em>ឯកសារដាក់បញ្ចូល</em>។ key, ជជែក និងឯកសារទាំងអស់ស្ថិតនៅក្នុង tab របស់អ្នកតែប៉ុណ្ណោះ។',
    'h3.modelres': 'ការដោះស្រាយម៉ូដែល',
    'p.modelres': 'ពេល operator កំណត់ <strong>Allowed models</strong> ផ្លូវកាត់ផ្គូផ្គង <code>model</code> របស់អ្នកតាមលំដាប់នេះ៖ ID ត្រឹមត្រូវ, បន្ទាប់មកឈ្មោះខ្លីដោយគ្មានបុព្វបទ <code>org/</code>, បន្ទាប់មកឈ្មោះដោយលុប <code>-free</code> / <code>:free</code>។ ឈ្មោះខ្លី និង <code>-free</code> ដោះស្រាយបានតែពេលត្រូវនឹងម៉ូដែលអនុញ្ញាតតែមួយប៉ុណ្ណោះ; ចំណុចផ្សេងទៀតត្រូវបដិសេធដោយ <code>400 model_not_allowed</code>។ ពេលគ្មាន allowlist, ID ដែលសុំត្រូវបញ្ជូនដូចដើម។',
    'h3.streaming': 'Streaming',
    'p.streaming': 'ជាមួយ <code>"stream": true</code> ចម្លើយគឺ <code>text/event-stream</code> បញ្ជូនដោយផ្ទាល់ពី provider បញ្ចប់ដោយ <code>data: [DONE]</code>។ រាល់ chunk កំណត់ឡើងវិញពេលវាស់អសកម្ម។ បើ provider ស្ងាត់លើសពេល timeout, stream ត្រូវបញ្ចប់ ហើយសំណើត្រូវកត់ត្រាជា <code>502 upstream_timeout</code>; ព្យាយាមម្ដងទៀត ឬភ្ជាប់ឡើងវិញ។',
    'note.limits': '<strong>ដែនកំណត់៖</strong> តួសំណើ 1 MB តាមលំនាំដើម (operator អាចបង្កើនដល់ 10 MB), ពេលអសកម្ម provider 120 វិនាទី (កំណត់បាន 1&ndash;600 វិនាទី), ចម្លើយមិន stream 10 MB។ ប្រើ <code>stream: true</code> សម្រាប់លទ្ធផលវែង។',
    'msg.intro': 'ចុងក្រោយត្រូវគ្នានឹង Anthropic Messages សម្រាប់ Claude Code CLI, Anthropic SDKs និងកម្មវិធី Messages-API ណាមួយ។ ផ្លូវកាត់បកប្រែសំណើទៅ Chat Completions នៅ upstream ហើយបកប្រែចម្លើយត្រឡប់វិញ ដូច្នេះ key <code>sk-ozollm-...</code> ដូចគ្នា, allowlist ម៉ូដែល, ដែនកំណត់ rate, ថវិជ្ជាប្រចាំខែ និងការកត់ត្រាសំណើដូចនៅ <a href="#chat">/v1/chat/completions</a>។ ផ្ទៀងផ្ទាត់ដោយ <code>x-api-key: sk-ozollm-...</code> ឬ <code>Authorization: Bearer sk-ozollm-...</code>; header <code>anthropic-version</code> និង <code>anthropic-beta</code> ទទួលបាន និងមិនចាំបាច់។',
    'h3.streamevents': 'ព្រឹត្តិការណ៍ streaming',
    'p.streamevents': 'ជាមួយ <code>"stream": true</code> ចម្លើយគឺ <code>text/event-stream</code> ក្នុងរូបរាងព្រឹត្តិការណ៍ Anthropic៖',
    'note.msgerrors': '<strong>កំហុស</strong>ប្រើទម្រង់ Anthropic <code>{"type":"error","error":{"type":"...","message":"..."}}</code> ជាមួយប្រភេទដូចជា <code>invalid_request_error</code>, <code>authentication_error</code>, <code>rate_limit_error</code>, <code>overloaded_error</code> និង <code>api_error</code>។ ទំហំតួ, timeout និងការកត់ត្រាកំហុសដូច <a href="#chat">Chat completions</a>។',
    'p.counttokens': 'ត្រឡប់ <code>{"input_tokens": N}</code> — ប៉ាន់ស្មានគណនាក្នុងស្រុកពីតួសំណើ។ មិនហៅ provider, មិនបរិភោគ prompt tokens, មិនកត់ត្រា និងមិនរាប់បញ្ចូលដែនកំណត់ rate របស់ key។ មានប្រយោជន៍សម្រាប់ពិនិត្យបរិបទមុន (Claude Code ហៅវាដោយស្វ័យប្រវត្តិ)។',
    'p.plugplay': 'ការដំឡើងអតិថិជនរួចស្រេចនៅក្នុងមគ្គុទ្ទេសក៍ <a href="#claude-code">Claude Code CLI</a>។',
    'models.intro': 'រាយ model ID ដែល key របស់អ្នកអាចប្រើ ក្នុងទម្រង់ list របស់ OpenAI។ <code>/v1/models/user</code> គឺជាឈ្មោះហៅក្រៅត្រូវគ្នា។ បើ operator បានកំណត់ <strong>Allowed models</strong> ទាំងនោះត្រូវត្រឡប់; បើមិនដូច្នេះ បញ្ជីមានតែម៉ូដែលលំនាំដើមរបស់ផ្លូវកាត់។',
    'models.see': 'មើល <a href="#chat">ការដោះស្រាយម៉ូដែល</a> សម្រាប់របៀបផ្គូផ្គងឈ្មោះខ្លី និងចំណាប់ខ្មាំង <code>-free</code>។',
    'usage.intro': 'ត្រឡប់ការប្រើប្រាស់សម្រាប់ key ដែលហៅតែប៉ុណ្ណោះ៖ ដែនកំណត់របស់វា, សរុបរួម និងសំណើថ្មីបំផុត 50។ គ្មាន key ដទៃ, អាសយដ្ឋាន IP ឬអាថ៌កំបាំង upstream ដែលរួមបញ្ចូលទេ។ មើល <a href="/checkkey">ពិនិត្យ key</a> សម្រាប់ក្រាហ្វិក, ម៉ែត្រថវិជ្ជាប្រចាំខែ និងការនាំចេញ CSV។',
    'note.usage': '<code>rate_limit_rpm</code> និង <code>monthly_token_budget</code> ជា <code>0</code> មានន័យថាគ្មានដែនកំណត់។ <code>tokens_used_month</code> កំណត់ឡើងវិញនៅថ្ងៃទី១ នៃខែ UTC នីមួយៗ។ បើតាំងព័ត៌មានប្រើប្រាស់មិនអាចប្រើបាន ចុងក្រោយត្រឡប់ <code>503 usage_unavailable</code>។',
    'fetch.intro': 'ឧបករណ៍អានទំព័រតូចមួយការពារ SSRF នៅខាងក្រោយ <a href="/chat">Chat Agent</a>&rsquo;s <code>fetch_url</code> ដែលអតិថិជនផ្ទៀងផ្ទាត់ណាមួយក៏អាចប្រើបានដែរ។ វាទាញ URL <code>http://</code> ឬ <code>https://</code> សាធារណៈ ហើយត្រឡប់អត្ថបទអានបាន៖ HTML រុញច្រានទៅជាឈ្មោះ និងអត្ថបទមើលឃើញ ខណៈ JSON, XML, Markdown និងអត្ថបទធម្មតាត្រឡប់ដូចដើម។ វាមិនហៅ provider LLM upstream និងមិនបរិភោគ token ទេ ប៉ុន្តែការហៅមួយៗរាប់បញ្ចូលដែនកំណត់ក្នុងមួយនាទីរបស់ key។',
    'note.guards': '<strong>ការការពារ និងដែនកំណត់៖</strong> <code>url</code> ចាំបាច់ (អតិបរមា 2048 តួអក្សរ) ហើយ <code>max_chars</code> លំនាំដើម 12000 (កំណត់ 500&ndash;16000)។ ទទួលតែ URL http/https ដោយគ្មានព័ត៌មានផ្ទៀងផ្ទាត់បញ្ចូល។ Loopback, បណ្ដាញឯកជន, link-local, carrier-grade NAT, multicast, unique-local IPv6 និងឈ្មោះ host ខាងក្នុង (<code>localhost</code>, <code>*.local</code>, <code>*.internal</code>, metadata hosts, &hellip;) ត្រូវបិទ ហើយការបញ្ជូនបន្តនីមួយៗ (អតិបរមា 4) ត្រូវពិនិត្យឡើងវិញតាមក្បួនដូចគ្នា។ សំណើអស់ពេលបន្ទាប់ពី 12 វិនាទី, អានច្រើនបំផុត 400 KB, ហើយទទួលតែប្រភេទមាតិកា HTML, XML, JSON, Markdown និងអត្ថបទធម្មតា។ តួសំណើ និងមាតិកាទំព័រដែលទាញមិនត្រូវកត់ត្រាឬរក្សាទុកទេ; កំហុសប្រើទម្រង់ស្តង់ដារ ជាមួយកូដដូចជា <code>invalid_url</code>, <code>url_not_allowed</code>, <code>unsupported_content_type</code>, <code>too_many_redirects</code>, <code>fetch_timeout</code> និង <code>fetch_failed</code>។',
    'sec.health': 'ស្ថានភាព',
    'health.p1': 'គ្មានការផ្ទៀងផ្ទាត់។ ការពិនិត្យសុខភាពសាមញ្ញសម្រាប់ការត្រួតពិនិត្យ uptime។',
    'health.p2': 'គ្មានការផ្ទៀងផ្ទាត់។ ចំណាំស្ថានភាពផ្លូវកាត់ និង provider សាធារណៈ ដោយផ្អែកលើសំណើចុងក្រោយដែលបានកត់ត្រា (ការបញ្ឈប់ពីអតិថិជនមិនរាប់បញ្ចូល)។',
    'p.health.after': '<code>provider.status</code> គឺ <code>ok</code> (សំណើចុងក្រោយជោគជ័យ), <code>degraded</code> (សំណើចុងក្រោយបរាជ័យ) ឬ <code>unknown</code> (មិនទាន់មានសំណើកត់ត្រា ឬទុកស្ថានភាពមិនអាចប្រើបាន)។ <code>last_request_status</code> និង <code>last_request_at</code> លុបពេលគ្មានសំណើកត់ត្រា។ លទ្ធផលត្រូវ cache មួយរយៈពេលខ្លី (3 វិនាទីតាមលំនាំដើម) ហើយផ្ញើជាមួយ <code>Cache-Control: no-store</code>។',
    'sec.errors': 'កំហុស និងដែនកំណត់',
    'errors.intro': 'កំហុសនៅ Chat Completions ប្រើទម្រង់ JSON របស់ OpenAI ហើយរួមបញ្ចូល <code>code</code> ដែលម៉ាស៊ីនអាចអាន ព្រមទាំង <code>hint</code> ដែលអាចអនុវត្តបាន។ កំហុស provider upstream ត្រូវធ្វើឲ្យមានទម្រង់ដូចគ្នាដោយសារសារដែលបានធ្វើឲ្យស្អាត។ <code>POST /v1/messages</code> ត្រឡប់កំហុសទម្រង់ Anthropic ជំនួសវិញ៖ <code>{ "type": "error", "error": { "type": "...", "message": "..." } }</code>។',
    'h3.ratelimits': 'ដែនកំណត់ rate និងកូតា',
    'p.ratelimits': 'ដែនកំណត់ផ្ដោតលើ key ម្នាក់ៗ កំណត់ដោយ operator និងអនុវត្តនៅ <code>POST /v1/chat/completions</code> និង <code>POST /v1/messages</code>។ <code>rate_limit_rpm</code> ជា <code>0</code> មានន័យថាមិនកំណត់; បើមិនដូច្នេះ សំណើរាប់ក្នុងបង្អួច 60 វិនាទីនិមិត្ត ហើយសំណើលើដែនកំណត់ទទួល <code>429 rate_limit_exceeded</code>។ <code>monthly_token_budget</code> ជា <code>0</code> មានន័យថាគ្មានថវិជ្ជា; បើមិនដូច្នេះ token ដែល provider រាយការណ៍ត្រូវបូកក្នុងខែ UTC ហើយសំណើទទួល <code>429 insufficient_quota</code> ពេលដល់ថវិជ្ជា។ ទាំងពីររួមបញ្ចូល <code>Retry-After</code> ដែលបង្ហាញដល់កម្មវិធីរុករកតាម CORS។ Operator អាចបន្ថែម token ថ្មីទៅថវិជ្ជាប្រចាំខែពីផ្ទាំងគ្រប់គ្រងដោយមិនកំណត់ឡើងវិញ token ដែលបានប្រើ។',
    'h3.timeouts': 'Timeout និងដែនទំហំ',
    'p.timeouts': 'លំនាំដើម៖ តួសំណើ 1 MB (<code>MAX_BODY_BYTES</code>, ដល់ 10 MB), ពេលអសកម្ម provider 120 វិនាទី (<code>UPSTREAM_TIMEOUT_MS</code>, 1&ndash;600 វិនាទី), ចម្លើយមិន stream 10 MB។ ក្នុងទម្រង់ streaming រាល់ chunk ពី provider កំណត់ឡើងវិញពេលវាស់អសកម្ម ហើយ buffer SSE ដាក់កម្រិត 1&nbsp;M តួអក្សរ ដូច្នេះចម្លើយវែងគួរប្រើ <code>stream: true</code> ជានិច្ច។',
    'h3.cors': 'CORS',
    'p.cors': 'ការ preflight <code>OPTIONS</code> នៅ <code>/v1/*</code> ត្រឡប់ <code>204</code> ជាមួយ <code>Access-Control-Allow-Methods: GET, POST, OPTIONS</code>, <code>Access-Control-Allow-Headers: Authorization, Content-Type, x-api-key, anthropic-version, anthropic-beta, X-Gateway-Client</code>, <code>Access-Control-Expose-Headers: Retry-After</code> និង max age 24&nbsp;ម៉ោង។ <code>CORS_ORIGIN</code> លំនាំដើម <code>*</code>; operator អាចកំណត់ទៅបញ្ជី origin ដាច់ដោយក្បៀស (សំណើពី origin ផ្សេងនឹងមិនទទួល header CORS ទេ)។',
    'sec.privacy': 'ភាពឯកជន និងទិន្នន័យ',
    'privacy.intro': 'Prompt និងចម្លើយ <strong>មិនត្រូវរក្សាទុក</strong>ដោយផ្លូវកាត់។ តួសំណើបញ្ជូនទៅ provider upstream ហើយចម្លើយត្រឡប់ដោយមិនរក្សាទុក។',
    'ft.checkkey': 'ពិនិត្យ key',
    'ft.health': 'ស្ថានភាព',
    'toc.title': 'ក្នុងទំព័រនេះ'
  };
  /* Error meanings (indexed) */
  var KM_ERRORS = [
    'តួមិនមែន JSON ត្រឹមត្រូវ ឬគ្មានអារេ <code>messages</code>។',
    '<code>model</code> មិនមែនជាខ្សែអក្សរ, វែងជាង 200 តួអក្សរ, ឬមានតួអក្សរគ្រប់គ្រង។',
    'ម៉ូដែលមិននៅក្នុង allowlist របស់ផ្លូវកាត់។ ប្រើ ID ពី <code>/v1/models</code>។',
    'key បាត់, ខូចទម្រង់, មិនស្គាល់ ឬត្រូវបានដកហៅ។ ពិនិត្យចន្លោះបន្ថែម ហើយផ្ញើ <code>Authorization: Bearer sk-ozollm-...</code>។',
    'ផ្លូវ ឬវិធីមិនស្គាល់ក្រោម <code>/v1</code>។ ហៅ <code>GET /v1</code> សម្រាប់បញ្ជីចុងក្រោយ។',
    'តួលើសដែនផ្លូវកាត់ (1 MB តាមលំនាំដើម)។ កាត់បន្ថយជជែក ឬការភ្ជាប់។',
    'ដល់ដែនកំណត់សំណើក្នុងមួយនាទីរបស់ key។ រង់ចាំ <code>Retry-After</code> វិនាទី (បង្អួច 60 វិនាទីបន្ទាប់)។',
    'ថវិជ្ជា token ប្រចាំខែរបស់ key អស់។ <code>Retry-After</code> គឺចំនួនវិនាទីដល់ថ្ងៃទី១ នៃខែបន្ទាប់ (UTC)។',
    'Provider អស់ពេល ឬ stream ស្ងាត់លើសពេលអសកម្ម។ ព្យាយាមម្ដងទៀត ឬ stream ចម្លើយវែង។',
    'ផ្លូវកាត់ភ្ជាប់ provider មិនបាន ឬបាត់បង់ចម្លើយពេលឆ្លើយ។ ព្យាយាមម្ដងទៀតឆាប់ៗ។',
    'ចម្លើយមិន stream លើសដែន 10 MB។ ប្រើ <code>stream: true</code>។',
    'Operator ផ្លូវកាត់មិនទាន់កំណត់ provider API key។',
    'កំហុសតាំងព័ត៌មានផ្លូវកាត់។ ព្យាយាមម្ដងទៀតឆាប់ៗ (<code>Retry-After: 5</code> នៅការពិនិត្យ rate limit)។',
    'Provider បដិសេធសំណើ។ ស្ថានភាពបញ្ជូនដោយផ្ទាល់ជាមួយតួដែលបានធ្វើឲ្យមានទម្រង់ និង <code>hint</code>; <code>Retry-After</code> បញ្ជូនបន្តពេល provider ផ្ញើវា។ Provider 3xx ក្លាយជា <code>502</code>។'
  ];
  /* Privacy table (indexed) */
  var KM_PRIVACY = [
    ['Prompt, ចម្លើយ, ឧបករណ៍', 'បញ្ជូនបន្តតែប៉ុណ្ណោះ។ មិនដែលសរសេរទៅតាំងព័ត៌មាន ឬ log ផ្លូវកាត់ទេ។'],
    ['ទិន្នន័យមេតាសំណើ', 'រក្សាទុកតាម chat completion នីមួយៗ៖ ពេល, key ID, ម៉ូដែល, វិធី, ផ្លូវ, ស្ថានភាព, រយៈពេល, prompt/completion/total tokens, IP អតិថិជន, ឈ្មោះ client និង User-Agent ដែលរកឃើញ និងសម្រាប់បរាជ័យ សារកំហុសដែលបានធ្វើឲ្យស្អាត (អតិបរមា 500 តួអក្សរ), កូដកំហុស និងប្រភេទកំហុស។'],
    ['ការមើលឃើញការប្រើប្រាស់', '<code>GET /v1/usage</code> និង <a href="/checkkey">ពិនិត្យ key</a> ត្រឡប់តែសរុបរបស់ key ដែលហៅ និងសំណើថ្មីបំផុត 50 — ពេល, ម៉ូដែល, ស្ថានភាព, រយៈពេល និងចំនួន token។ គ្មាន IP, គ្មាន key ដទៃ, គ្មានអាថ៌កំបាំង upstream។'],
    ['API keys', 'រក្សាទុកជា SHA-256 hash សម្រាប់ផ្ទៀងផ្ទាត់ ព្រមទាំងបុព្វបទខ្លីមើលឃើញ (ជាឧទាហរណ៍ <code>sk-ozollm-1a2b3c4</code>)។ ចម្លងដែលអាចសង់បានរក្សាទុកក្នុងជួរឈរតែអ្នកគ្រប់គ្រងប៉ុណ្ណោះ ដូច្នេះ operator អាចមើល key ពេញឡើងវិញពីផ្ទាំងគ្រប់គ្រងដែលការពារដោយពាក្យសម្ងាត់។ key ដែលបង្កើតមុនពេលបើកការសង់ key មិនអាចបង្ហាញបានទេ ហើយអាចបង្វិលទៅអាថ៌កំបាំងថ្មីដែលអាចសង់បាន ដែលធ្វើឲ្យចំណាស់មិនដំណើរការ។'],
    ['ឧបករណ៍រុករក', '<a href="/chat">Chat Agent</a> និង <a href="/checkkey">ពិនិត្យ key</a> រក្សា key, ម៉ូដែល, សារ និងលទ្ធផលឧបករណ៍របស់អ្នកក្នុងអង្គចងចាំទំព័រសម្រាប់ tab បច្ចុប្បន្នតែប៉ុណ្ណោះ — គ្មានអ្វីសរសេរទៅការផ្ទុករបស់កម្មវិធីរុករក ហើយគ្មានអ្វីរក្សាទុកដោយផ្លូវកាត់។ ប្រវត្តិដែលនាំចេះត្រូវទាញយកតែពេលអ្នកចុច <em>Export .md</em> ប៉ុណ្ណោះ។'],
    ['ឧបករណ៍អានទំព័រវេប', 'ពេលឧបករណ៍ <code>fetch_url</code> របស់ Chat Agent ប្រើ, URL ត្រូវផ្ញើទៅ <code>POST /v1/tools/fetch</code> នៅផ្លូវកាត់នេះ ដែលទាញទំព័រសាធារណៈជំនួសអ្នក ហើយត្រឡប់អត្ថបទអានបានទៅ tab។ តួសំណើ និងមាតិកាទំព័រដែលទាញមិនកត់ត្រា ឬរក្សាទុកទេ។ ឧបករណ៍ Chat Agent ផ្សេងទៀតដំណើរការក្នុងកម្មវិធីរុករក។']
  ];
  function all(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function remember(el, attr){
    if(!el.hasAttribute(attr)) el.setAttribute(attr, el.innerHTML);
  }
  var ERROR_SEL = '#errors tbody tr td[data-label="Meaning & fix"]';
  var PRIVACY_SEL = '#privacy tbody tr td[data-label="Handling"]';
  var PRIVACY_DATA_SEL = '#privacy tbody tr td[data-label="Data"]';
  function applyLang(lang){
    document.documentElement.setAttribute('lang', lang);
    try { localStorage.setItem('docs-lang', lang); } catch(e){}
    var toggle = document.getElementById('lang-toggle');
    if(toggle) toggle.textContent = lang === 'km' ? 'English' : 'ខ្មែរ';
    all('[data-i18n]').forEach(function(el){
      var key = el.getAttribute('data-i18n');
      if(!KM[key]) return;
      if(lang === 'km'){ remember(el, 'data-en-text'); el.textContent = fill(KM[key]); }
      else if(el.hasAttribute('data-en-text')) el.innerHTML = el.getAttribute('data-en-text');
    });
    all('[data-i18n-html]').forEach(function(el){
      var key = el.getAttribute('data-i18n-html');
      if(!KM[key]) return;
      if(lang === 'km'){ remember(el, 'data-en-text'); el.innerHTML = fill(KM[key]); }
      else if(el.hasAttribute('data-en-text')) el.innerHTML = el.getAttribute('data-en-text');
    });
    all('[data-i18n-ph]').forEach(function(el){
      var key = el.getAttribute('data-i18n-ph');
      if(!KM[key]) return;
      if(lang === 'km'){
        if(!el.hasAttribute('data-en-ph')) el.setAttribute('data-en-ph', el.getAttribute('placeholder') || '');
        el.setAttribute('placeholder', fill(KM[key]));
      } else if(el.hasAttribute('data-en-ph')) el.setAttribute('placeholder', el.getAttribute('data-en-ph'));
    });
    all(ERROR_SEL).forEach(function(td, i){
      if(!KM_ERRORS[i]) return;
      if(lang === 'km'){ remember(td, 'data-en-text'); td.innerHTML = fill(KM_ERRORS[i]); }
      else if(td.hasAttribute('data-en-text')) td.innerHTML = td.getAttribute('data-en-text');
    });
    all(PRIVACY_SEL).forEach(function(td, i){
      if(!KM_PRIVACY[i]) return;
      if(lang === 'km'){ remember(td, 'data-en-text'); td.innerHTML = fill(KM_PRIVACY[i][1]); }
      else if(td.hasAttribute('data-en-text')) td.innerHTML = td.getAttribute('data-en-text');
    });
    all(PRIVACY_DATA_SEL).forEach(function(td, i){
      if(!KM_PRIVACY[i]) return;
      if(lang === 'km'){ remember(td, 'data-en-text'); td.textContent = KM_PRIVACY[i][0]; }
      else if(td.hasAttribute('data-en-text')) td.innerHTML = td.getAttribute('data-en-text');
    });
    var lead = document.getElementById('type-lead');
    if(lead){
      if(lang === 'km'){ remember(lead, 'data-en-text'); lead.textContent = fill(KM['lead.overview'] || ''); }
      else if(lead.hasAttribute('data-en-text')) lead.innerHTML = lead.getAttribute('data-en-text');
    }
    var tocTitle = document.querySelector('.page-toc-title');
    if(tocTitle){
      if(lang === 'km'){ remember(tocTitle, 'data-en-text'); tocTitle.textContent = KM['toc.title']; }
      else if(tocTitle.hasAttribute('data-en-text')) tocTitle.innerHTML = tocTitle.getAttribute('data-en-text');
    }
    all('.code-scroll-hint').forEach(function(el){
      el.textContent = lang === 'km' ? (KM['code.scroll'] || 'Scroll →') : 'Scroll →';
    });
    var sideToggleCurrent = document.getElementById('side-toggle-current');
    if(sideToggleCurrent){
      var activeLink = document.querySelector('nav.side a.is-active');
      if(activeLink) sideToggleCurrent.textContent = (activeLink.textContent || '').trim();
    }
  }
  var toggle = document.getElementById('lang-toggle');
  var current = 'en';
  if(toggle){
    toggle.addEventListener('click', function(){
      current = document.documentElement.getAttribute('lang') === 'km' ? 'en' : 'km';
      applyLang(current);
    });
  }
  var saved = 'en';
  try { saved = localStorage.getItem('docs-lang') || 'en'; } catch(e){}
  if(saved === 'km') applyLang('km');
})();

/* docs script 2 */
(function(){
  var originUrl = /^https?:$/.test(location.protocol) ? location.origin : 'https://llm-cloudflare-gateway.hengk7401.workers.dev';
  var baseUrl = originUrl + '/v1';
  var toastTimer;
  function toast(message){
    var el = document.getElementById('toast');
    el.textContent = message;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ el.classList.remove('show'); }, 3200);
  }
  // Typewriter intro.
  var typeEl = document.getElementById('type-lead');
  if(typeEl){
    var typeText = typeEl.getAttribute('data-typewriter') || typeEl.textContent;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduceMotion){
      typeEl.textContent = typeText;
    } else {
      var leadP = typeEl.parentNode;
      if(leadP && leadP.tagName === 'P') leadP.style.minHeight = leadP.offsetHeight + 'px';
      typeEl.textContent = '';
      var caret = document.createElement('span');
      caret.className = 'type-cursor';
      caret.setAttribute('aria-hidden', 'true');
      typeEl.insertAdjacentElement('afterend', caret);
      var charIndex = 0;
      (function typeNext(){
        typeEl.textContent = typeText.slice(0, charIndex);
        charIndex++;
        if(charIndex <= typeText.length){
          setTimeout(typeNext, 16 + Math.random() * 22);
        } else {
          caret.classList.add('done');
          if(leadP && leadP.tagName === 'P') leadP.style.minHeight = '';
        }
      })();
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-base-url], #base-url, code'), function(el){
    if(el.textContent.indexOf('{{BASE_URL}}') !== -1){
      el.textContent = el.textContent.replace(/\{\{BASE_URL\}\}/g, baseUrl);
    }
    if(el.textContent.indexOf('{{ORIGIN}}') !== -1){
      el.textContent = el.textContent.replace(/\{\{ORIGIN\}\}/g, originUrl);
    }
  });
  async function copyText(text){
    if(navigator.clipboard && window.isSecureContext){
      await navigator.clipboard.writeText(text);
      return;
    }
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  Array.prototype.forEach.call(document.querySelectorAll('button.copy'), function(btn){
    btn.addEventListener('click', async function(){
      var targetId = btn.getAttribute('data-copy');
      var text = targetId ? (document.getElementById(targetId)?.textContent || '') : baseUrl;
      var label = btn.dataset.label || btn.textContent;
      btn.dataset.label = label;
      btn.classList.remove('copied');
      clearTimeout(btn._copyTimer);
      try {
        await copyText(text);
        toast('Copied to clipboard');
        btn.textContent = 'Copied';
        btn.classList.add('copied');
      } catch (e) {
        toast('Could not copy - select manually');
        btn.textContent = 'Select manually';
      }
      btn._copyTimer = setTimeout(function(){ btn.textContent = label; btn.classList.remove('copied'); }, 1500);
    });
  });

  // Code blocks: edge fades, scroll hint, and horizontal keyboard scrolling.
  (function(){
    var blocks = [];
    function isKm(){ return document.documentElement.getAttribute('lang') === 'km'; }
    function syncBlock(wrap){
      var pre = wrap.querySelector('pre');
      if(!pre) return;
      var max = pre.scrollWidth - pre.clientWidth;
      var atStart = pre.scrollLeft <= 2;
      var atEnd = pre.scrollLeft >= max - 2;
      wrap.classList.toggle('has-left', max > 2 && !atStart);
      wrap.classList.toggle('has-right', max > 2 && !atEnd);
      if(max > 2) pre.setAttribute('tabindex', '0');
      else pre.removeAttribute('tabindex');
    }
    function syncAll(){
      for(var i = 0; i < blocks.length; i++) syncBlock(blocks[i]);
    }
    Array.prototype.forEach.call(document.querySelectorAll('main pre'), function(pre){
      if(pre.parentNode && pre.parentNode.classList && pre.parentNode.classList.contains('code-block')) return;
      var wrap = document.createElement('div');
      wrap.className = 'code-block';
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
      var fadeLeft = document.createElement('span');
      fadeLeft.className = 'code-fade code-fade-left';
      fadeLeft.setAttribute('aria-hidden', 'true');
      var fadeRight = document.createElement('span');
      fadeRight.className = 'code-fade code-fade-right';
      fadeRight.setAttribute('aria-hidden', 'true');
      var hint = document.createElement('span');
      hint.className = 'code-scroll-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = isKm() ? 'រំកិល →' : 'Scroll →';
      wrap.appendChild(fadeLeft);
      wrap.appendChild(fadeRight);
      wrap.appendChild(hint);
      pre.addEventListener('scroll', function(){ syncBlock(wrap); }, { passive: true });
      blocks.push(wrap);
    });
    syncAll();
    window.requestAnimationFrame(syncAll);
    window.addEventListener('resize', function(){ window.requestAnimationFrame(syncAll); });
    window.addEventListener('load', syncAll);
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(syncAll);
    if(window.ResizeObserver){
      var codeResizeObserver = new ResizeObserver(function(){ syncAll(); });
      blocks.forEach(function(wrap){ codeResizeObserver.observe(wrap); });
    }
    if(window.MutationObserver){
      new MutationObserver(function(){ window.requestAnimationFrame(syncAll); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
    var langToggle = document.getElementById('lang-toggle');
    if(langToggle) langToggle.addEventListener('click', function(){ setTimeout(syncAll, 30); });
  })();

  // Sidebar section filter.
  var side = document.querySelector('nav.side');
  var sideWrap = document.querySelector('.side-wrap');
  var sideToggle = document.getElementById('side-toggle');
  var sideToggleCurrent = document.getElementById('side-toggle-current');
  var filterInput = document.getElementById('doc-filter');
  var filterClear = document.getElementById('doc-filter-clear');
  var emptyNote = document.getElementById('doc-empty');
  var navLinks = side ? Array.prototype.slice.call(side.querySelectorAll('a')) : [];
  var mqMobile = window.matchMedia ? window.matchMedia('(max-width: 920px)') : null;
  function sideIsMobile(){ return !mqMobile || mqMobile.matches; }
  var sideHidden = false;
  function setSideHidden(hidden){
    if(!sideWrap) return;
    if(!sideIsMobile() || sideWrap.classList.contains('open')) hidden = false;
    hidden = !!hidden;
    if(sideHidden === hidden) return;
    sideHidden = hidden;
    sideWrap.classList.toggle('is-hidden', hidden);
  }
  function setSideOpen(open){
    if(!sideWrap || !sideToggle) return;
    open = !!open && sideIsMobile();
    sideWrap.classList.toggle('open', open);
    sideToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if(open) setSideHidden(false);
  }
  function refreshSideToggleLabel(){
    if(!sideToggleCurrent) return;
    var activeLink = sideWrap ? sideWrap.querySelector('nav.side a.is-active') : null;
    if(activeLink) sideToggleCurrent.textContent = (activeLink.textContent || '').trim();
  }
  if(sideToggle && sideWrap){
    sideToggle.addEventListener('click', function(){ setSideOpen(!sideWrap.classList.contains('open')); });
    document.addEventListener('keydown', function(ev){
      if(ev.key === 'Escape' && sideWrap.classList.contains('open')){
        setSideOpen(false);
        sideToggle.focus();
      }
    });
    document.addEventListener('pointerdown', function(ev){
      if(sideWrap.classList.contains('open') && !sideWrap.contains(ev.target)) setSideOpen(false);
    });
    navLinks.forEach(function(a){
      a.addEventListener('click', function(){ if(sideIsMobile()) setSideOpen(false); });
    });
    if(mqMobile){
      var onMqChange = function(){
        if(!mqMobile.matches){ setSideOpen(false); setSideHidden(false); }
        else setSideHidden(false);
      };
      if(mqMobile.addEventListener) mqMobile.addEventListener('change', onMqChange);
      else if(mqMobile.addListener) mqMobile.addListener(onMqChange);
    }
  }
  // Collapse the sticky mobile "Contents" bar while reading down; reveal on scroll up or near the top.
  var lastScrollY = window.scrollY || window.pageYOffset || 0;
  var sideScrollTick = false;
  function updateSideVisibility(){
    sideScrollTick = false;
    var y = window.scrollY || window.pageYOffset || 0;
    var dy = y - lastScrollY;
    lastScrollY = y;
    if(!sideIsMobile()){ setSideHidden(false); return; }
    if(sideWrap && sideWrap.classList.contains('open')){ setSideHidden(false); return; }
    if(y < 160){ setSideHidden(false); return; }
    if(dy > 4) setSideHidden(true);
    else if(dy < -4) setSideHidden(false);
  }
  window.addEventListener('scroll', function(){
    if(!sideScrollTick){
      sideScrollTick = true;
      window.requestAnimationFrame(updateSideVisibility);
    }
  }, { passive: true });
  window.addEventListener('resize', function(){ window.requestAnimationFrame(updateSideVisibility); });
  var topbarEl = document.querySelector('.topbar');
  function syncTopbarHeight(){
    if(topbarEl) document.documentElement.style.setProperty('--docs-topbar-h', topbarEl.offsetHeight + 'px');
  }
  syncTopbarHeight();
  window.addEventListener('resize', syncTopbarHeight);
  window.addEventListener('load', syncTopbarHeight);
  if(window.ResizeObserver && topbarEl) new ResizeObserver(syncTopbarHeight).observe(topbarEl);
  function applyFilter(){
    var q = (filterInput.value || '').trim().toLowerCase();
    var visible = 0;
    navLinks.forEach(function(a){
      var text = (a.textContent || '').toLowerCase();
      var match = !q || text.indexOf(q) !== -1;
      a.hidden = !match;
      if(match) visible++;
    });
    if(side){
      Array.prototype.forEach.call(side.children, function(child){
        if(!child.classList.contains('group')) return;
        var anyVisible = false;
        var node = child.nextElementSibling;
        while(node && !node.classList.contains('group')){
          if(node.tagName === 'A' && !node.hidden) anyVisible = true;
          node = node.nextElementSibling;
        }
        child.hidden = !anyVisible;
      });
    }
    if(filterClear) filterClear.hidden = !q;
    if(emptyNote) emptyNote.hidden = !q || visible > 0;
  }
  if(filterInput){
    filterInput.addEventListener('input', applyFilter);
    filterInput.addEventListener('keydown', function(ev){
      if(ev.key === 'Escape'){ filterInput.value = ''; applyFilter(); }
    });
    if(filterClear){
      filterClear.addEventListener('click', function(){
        filterInput.value = '';
        applyFilter();
        filterInput.focus();
      });
    }
    // Keyboard shortcuts: "/" focuses the section filter, Esc clears it.
    document.addEventListener('keydown', function(ev){
      if(ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var target = ev.target || {};
      var tag = String(target.tagName || '').toLowerCase();
      var editable = tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
      if(ev.key === '/' && !editable){
        ev.preventDefault();
        if(sideIsMobile() && sideWrap && sideToggle && !sideWrap.classList.contains('open')) setSideOpen(true);
        filterInput.focus();
        filterInput.select();
      } else if(ev.key === 'Escape' && filterInput.value && !editable){
        filterInput.value = '';
        applyFilter();
      }
    });
  }

  // Highlight the section currently in view in the sidebar.
  var sectionEls = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var linkFor = {};
  navLinks.forEach(function(a){
    var href = a.getAttribute('href') || '';
    if(href.charAt(0) === '#') linkFor[href.slice(1)] = a;
  });
  function setActive(id){
    navLinks.forEach(function(a){
      var on = (a.getAttribute('href') || '') === '#' + id;
      a.classList.toggle('is-active', on);
      if(on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    refreshSideToggleLabel();
  }
  if(location.hash){
    var initial = location.hash.slice(1);
    if(linkFor[initial]) setActive(initial);
  } else if(navLinks.length){
    var firstHref = navLinks[0].getAttribute('href') || '#overview';
    setActive(firstHref.slice(1));
  }
  var langBtn = document.getElementById('lang-toggle');
  if(langBtn) langBtn.addEventListener('click', refreshSideToggleLabel);
  var spy = null;
  var sectionVisibility = {};
  var spyResizeTimer = null;
  function startSpy(){
    if(!('IntersectionObserver' in window) || !sectionEls.length) return;
    if(spy) spy.disconnect();
    sectionVisibility = {};
    var topPx = (topbarEl ? topbarEl.offsetHeight : 68) + (sideIsMobile() ? 82 : 8);
    spy = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ sectionVisibility[en.target.id] = en.isIntersecting; });
      var current = '';
      for(var i = 0; i < sectionEls.length; i++){
        if(sectionVisibility[sectionEls[i].id]){ current = sectionEls[i].id; break; }
      }
      if(!current){
        for(var j = 0; j < sectionEls.length; j++){
          if(sectionEls[j].getBoundingClientRect().top <= topPx + 20) current = sectionEls[j].id;
        }
      }
      if(current) setActive(current);
    }, { rootMargin: '-' + Math.round(topPx) + 'px 0px -55% 0px', threshold: 0 });
    sectionEls.forEach(function(s){ spy.observe(s); });
  }
  startSpy();
  window.addEventListener('resize', function(){
    clearTimeout(spyResizeTimer);
    spyResizeTimer = setTimeout(startSpy, 150);
  });
  window.addEventListener('load', startSpy);
  if(mqMobile){
    var onSpyMq = function(){ setTimeout(startSpy, 0); };
    if(mqMobile.addEventListener) mqMobile.addEventListener('change', onSpyMq);
    else if(mqMobile.addListener) mqMobile.addListener(onSpyMq);
  }
  window.addEventListener('hashchange', function(){
    var id = location.hash.slice(1);
    if(linkFor[id]) setActive(id);
  });

  // Reveal sections as they scroll into view.
  if('IntersectionObserver' in window && sectionEls.length){
    document.documentElement.classList.add('reveal-ready');
    var revealer = new IntersectionObserver(function(entries, obs){
      entries.forEach(function(en){
        if(en.isIntersecting){
          en.target.classList.add('in');
          obs.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.03 });
    sectionEls.forEach(function(s){ revealer.observe(s); });
  }

  // Scroll progress bar.
  var progress = document.getElementById('progress');
  if(progress){
    var progressTick = false;
    function drawProgress(){
      progressTick = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
    function queueProgress(){
      if(!progressTick){
        progressTick = true;
        window.requestAnimationFrame(drawProgress);
      }
    }
    window.addEventListener('scroll', queueProgress, { passive: true });
    window.addEventListener('resize', queueProgress);
    drawProgress();
  }

  // Next / previous pager at the end of each section.
  (function(){
    var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
    if(sections.length < 2) return;
    function escHtml(s){
      return String(s).replace(/[&<>"']/g, function(ch){
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
      });
    }
    function titleOf(sec){
      var h2 = sec.querySelector('h2');
      if(!h2) return '';
      var clone = h2.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll('.method, img'), function(el){ el.remove(); });
      return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    }
    sections.forEach(function(sec, i){
      if(i === sections.length - 1) return;
      var nav = document.createElement('nav');
      nav.className = 'doc-pager';
      nav.setAttribute('aria-label', 'Section pagination');
      var prev = i > 0 ? sections[i - 1] : null;
      var next = sections[i + 1];
      nav.innerHTML =
        (prev ? '<a href="#' + prev.id + '"><span class="pager-label">&larr; Previous</span><span class="pager-title">' + escHtml(titleOf(prev)) + '</span></a>' : '<span></span>') +
        '<a class="next" href="#' + next.id + '"><span class="pager-label">Next &rarr;</span><span class="pager-title">' + escHtml(titleOf(next)) + '</span></a>';
      sec.appendChild(nav);
    });
  })();

  // Sticky "On this page" mini table of contents (wide screens only).
  (function(){
    var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
    if(!sections.length) return;
    var toc = document.createElement('aside');
    toc.className = 'page-toc';
    toc.id = 'page-toc';
    toc.setAttribute('aria-label', 'On this page');
    toc.innerHTML = '<div class="page-toc-title">On this page</div>';
    document.body.appendChild(toc);
    var links = [];
    sections.forEach(function(sec){
      Array.prototype.forEach.call(sec.querySelectorAll('h3'), function(h3, idx){
        if(!h3.id) h3.id = sec.id + '--sub-' + (idx + 1);
        var a = document.createElement('a');
        a.href = '#' + h3.id;
        a.textContent = (h3.textContent || '').replace(/\s+/g, ' ').trim();
        toc.appendChild(a);
        links.push({ a: a, el: h3 });
      });
    });
    if(!links.length){ toc.remove(); return; }
    var current = null, ticking = false;
    function update(){
      ticking = false;
      var activeSec = null;
      sections.forEach(function(sec){
        if(sec.getBoundingClientRect().top - 130 <= 0) activeSec = sec;
      });
      if(!activeSec) activeSec = sections[0];
      var active = null;
      links.forEach(function(item){
        if(item.el.closest('section') !== activeSec) return;
        if(item.el.getBoundingClientRect().top <= 156) active = item;
      });
      var key = active ? active.el.id : activeSec.id + ':none';
      if(key === current) return;
      current = key;
      links.forEach(function(item){
        item.a.classList.toggle('is-active', !!active && item.el === active.el);
      });
    }
    function queue(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  })();

  // Page-wide cursor spotlight (fine pointers only).
  (function(){
    if(!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if(rm && rm.matches) return;
    var el = document.getElementById('bg-spotlight');
    if(!el) return;
    var x = -400, y = -400, tx = x, ty = y, raf = 0;
    function tick(){
      raf = 0;
      if(document.hidden) return;
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if(Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5) raf = requestAnimationFrame(tick);
    }
    function queue(){ if(!raf && !document.hidden) raf = requestAnimationFrame(tick); }
    window.addEventListener('pointermove', function(ev){
      if(document.hidden) return;
      tx = ev.clientX; ty = ev.clientY;
      el.style.opacity = '1';
      queue();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function(){ el.style.opacity = '0'; });
    window.addEventListener('blur', function(){ el.style.opacity = '0'; });
    document.addEventListener('visibilitychange', function(){
      if(!document.hidden) return;
      if(raf){ cancelAnimationFrame(raf); raf = 0; }
      el.style.opacity = '0';
    });
  })();
})();

/* docs cursor: dot + trailing ring */

(function(){
  'use strict';
  if(!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var dot = document.querySelector('.cursor-dot');
  var ring = document.querySelector('.cursor-ring');
  if(!dot || !ring) return;
  document.documentElement.classList.add('has-cursor-fx');
  var mx = -100, my = -100, rx = -100, ry = -100, shown = false, raf = 0;
  var INTERACTIVE = 'a,button,input,textarea,select,label,summary,[role="button"],[data-cursor]';
  function frame(){
    raf = 0;
    rx += (mx - rx) * 0.3;
    ry += (my - ry) * 0.3;
    dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
    ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
    if(shown && (Math.abs(mx - rx) > 0.2 || Math.abs(my - ry) > 0.2)) raf = requestAnimationFrame(frame);
  }
  function schedule(){ if(!raf) raf = requestAnimationFrame(frame); }
  function show(e){
    mx = e.clientX; my = e.clientY;
    if(!shown){ rx = mx; ry = my; }
    shown = true;
    dot.style.opacity = '1';
    ring.style.opacity = '1';
    schedule();
  }
  function hide(){ shown = false; dot.style.opacity = '0'; ring.style.opacity = '0'; }
  window.addEventListener('pointermove', function(e){ show(e); }, { passive: true });
  document.addEventListener('mouseover', function(e){
    var t = e.target;
    var hit = t && t.closest ? t.closest(INTERACTIVE) : null;
    dot.classList.toggle('is-hover', !!hit);
  ring.classList.toggle('is-hover', !!hit);
  });
  document.addEventListener('mousedown', function(){ dot.classList.add('is-down'); ring.classList.add('is-down'); });
  document.addEventListener('mouseup', function(){ dot.classList.remove('is-down'); ring.classList.remove('is-down'); });
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
})();
