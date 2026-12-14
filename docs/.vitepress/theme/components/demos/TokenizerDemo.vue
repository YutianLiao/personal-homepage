<template>
  <div class="tokenizer-demo">
    <!-- ── Masthead ── -->
    <header class="tokenizer-demo__hero">
      <div class="tokenizer-demo__hero-text">
        <div class="tokenizer-demo__crumb-row">
          <a :href="withBase('/demos/')" class="tokenizer-demo__crumb">← Demo 总览</a>
          <span class="tokenizer-demo__crumb-sep" aria-hidden="true">/</span>
          <span class="tokenizer-demo__eyebrow">Interactive Demo · NLP</span>
        </div>
        <h1 class="tokenizer-demo__title site-page-title">Tokenizer Visualizer</h1>
        <p class="tokenizer-demo__lede">
          语言模型读到的不是文字，而是一串整数。沿着切分粒度谱系切换算法，实时观察同一段文本如何被切分为
          token、编码为 UTF-8 字节，并最终映射为模型接收的词表 ID。
        </p>
      </div>
      <ol class="tokenizer-demo__howto" aria-label="使用步骤">
        <li><span class="tokenizer-demo__howto-num" aria-hidden="true">01</span>选算法</li>
        <li><span class="tokenizer-demo__howto-num" aria-hidden="true">02</span>输文本或挑示例</li>
        <li><span class="tokenizer-demo__howto-num" aria-hidden="true">03</span>悬停 / 点击显微检查</li>
      </ol>
    </header>

    <!-- ── Algorithm Spectrum ── -->
    <section class="tokenizer-demo__algos" aria-labelledby="tokenizer-algos-title">
      <div class="tokenizer-demo__section-head">
        <h2 id="tokenizer-algos-title" class="tokenizer-demo__section-title">分词算法谱系</h2>
        <p class="tokenizer-demo__section-note">从最细的字节级到最粗的词级，展示压缩率与词表规模的核心取舍</p>
      </div>

      <div class="tokenizer-demo__algo-grid" role="group" aria-label="选择分词算法">
        <button
          v-for="meta in TOKENIZER_META"
          :key="meta.id"
          type="button"
          class="tokenizer-demo__algo"
          :class="{
            'is-active': algorithmId === meta.id,
            'is-loading': vocabLoading && algorithmId === meta.id,
            'is-subword': meta.tier === 'subword'
          }"
          :aria-pressed="algorithmId === meta.id"
          :disabled="vocabLoading && algorithmId !== meta.id"
          @click="selectAlgorithm(meta.id)"
        >
          <span class="tokenizer-demo__algo-top">
            <span class="tokenizer-demo__algo-family">{{ meta.family }}</span>
            <span
              v-if="cardCount(meta.id) !== null"
              class="tokenizer-demo__algo-count"
              :title="`当前文本切分为 ${cardCount(meta.id)} 个 token`"
            >
              {{ cardCount(meta.id)?.toLocaleString() }} tok
            </span>
            <span
              v-else-if="meta.needsVocab && !readyVocab.has(meta.id)"
              class="tokenizer-demo__algo-tag"
            >
              按需加载
            </span>
          </span>
          <span class="tokenizer-demo__algo-name">{{ meta.name }}</span>
          <span class="tokenizer-demo__algo-label">{{ meta.label }}</span>
          <span class="tokenizer-demo__algo-models">{{ meta.models }}</span>
        </button>
      </div>

      <div class="tokenizer-demo__axis" aria-hidden="true">
        <span>细粒度 · 词表小 · 序列长</span>
        <span class="tokenizer-demo__axis-line" />
        <span class="tokenizer-demo__axis-mid">现代大模型主流子词区</span>
        <span class="tokenizer-demo__axis-line tokenizer-demo__axis-line--end" />
        <span>粗粒度 · 词表大 · 序列短</span>
      </div>
    </section>

    <!-- ── Workbench ── -->
    <div ref="workbenchRef" class="tokenizer-demo__workbench">
      <div class="tokenizer-demo__main">
        <!-- 01 Input -->
        <section class="tokenizer-demo__card tokenizer-demo__input" aria-labelledby="tokenizer-input-title">
          <header class="tokenizer-demo__card-head">
            <h2 id="tokenizer-input-title" class="tokenizer-demo__card-title">
              <span class="tokenizer-demo__step" aria-hidden="true">01</span>输入文本
            </h2>
            <div class="tokenizer-demo__card-actions">
              <span class="tokenizer-demo__card-meta">
                {{ stats.chars.toLocaleString() }} 字符 · {{ stats.bytes.toLocaleString() }} UTF-8 字节
              </span>
              <button
                type="button"
                class="tokenizer-demo__text-btn"
                :disabled="!inputText"
                @click="clearInput"
              >
                清空
              </button>
            </div>
          </header>

          <div class="tokenizer-demo__samples" role="group" aria-label="示例文本">
            <span class="tokenizer-demo__samples-label">示例</span>
            <button
              v-for="sample in SAMPLES"
              :key="sample.id"
              type="button"
              class="tokenizer-demo__sample"
              :class="{ 'is-active': activeSampleId === sample.id }"
              :aria-pressed="activeSampleId === sample.id"
              :title="sample.hint"
              @click="useSample(sample.text)"
            >
              {{ sample.label }}
            </button>
          </div>

          <textarea
            v-model="inputText"
            class="tokenizer-demo__textarea"
            rows="4"
            aria-label="输入文本"
            placeholder="输入任意文本——中文、英文、代码、数字或 Emoji，实时查看切分结果…"
            spellcheck="false"
          />
          <p v-if="inputClipped" class="tokenizer-demo__hint tokenizer-demo__hint--warn">
            文本超过 {{ INPUT_SOFT_LIMIT.toLocaleString() }} 字符，为保持交互流畅仅对前 {{ INPUT_SOFT_LIMIT.toLocaleString() }} 字符分词。
          </p>
        </section>

        <!-- 02 Output + Docked Inspector -->
        <section
          class="tokenizer-demo__card tokenizer-demo__output"
          :class="{ 'is-flashing': experimentFlash }"
          aria-labelledby="tokenizer-output-title"
          :aria-busy="vocabLoading"
        >
          <header class="tokenizer-demo__card-head">
            <div class="tokenizer-demo__card-title-group">
              <h2 id="tokenizer-output-title" class="tokenizer-demo__card-title">
                <span class="tokenizer-demo__step" aria-hidden="true">02</span>切分结果
                <span class="tokenizer-demo__card-algo">{{ activeMeta.name }}</span>
              </h2>
              <span class="tokenizer-demo__card-tagline">{{ activeMeta.tagline }}</span>
            </div>
            <div class="tokenizer-demo__segmented" role="group" aria-label="结果视图">
              <button
                v-for="mode in VIEW_MODES"
                :key="mode.id"
                type="button"
                :class="{ 'is-active': viewMode === mode.id }"
                :aria-pressed="viewMode === mode.id"
                @click="viewMode = mode.id"
              >
                {{ mode.label }}
              </button>
            </div>
          </header>

          <!-- Key metrics -->
          <dl class="tokenizer-demo__metrics">
            <div class="tokenizer-demo__metric tokenizer-demo__metric--primary">
              <dt>Token 总数</dt>
              <dd>{{ stats.count.toLocaleString() }}</dd>
            </div>
            <div class="tokenizer-demo__metric">
              <dt>字符 / Token</dt>
              <dd>{{ stats.ratio }}</dd>
            </div>
            <div class="tokenizer-demo__metric">
              <dt>字节 / Token</dt>
              <dd>{{ stats.bytesPerToken }}</dd>
            </div>
            <div class="tokenizer-demo__metric">
              <dt>{{ extraStat.label }}</dt>
              <dd :class="{ 'is-warn': extraStat.warn }">{{ extraStat.value }}</dd>
            </div>
          </dl>

          <!-- Stacked Token Composition Bar -->
          <div v-if="compositionSegments.length" class="tokenizer-demo__composition" aria-label="Token 类型构成">
            <div class="tokenizer-demo__comp-bar" role="img" :aria-label="compositionAria">
              <span
                v-for="seg in compositionSegments"
                :key="seg.kind"
                class="tokenizer-demo__comp-seg"
                :style="{
                  width: `${seg.pct}%`,
                  background: `var(--demo-token-color-${seg.colorIdx})`
                }"
                :title="`${seg.label}：${seg.count} 个（${Math.round(seg.pct)}%）`"
              />
            </div>
            <ul class="tokenizer-demo__comp-legend">
              <li v-for="seg in compositionSegments" :key="seg.kind">
                <span
                  class="tokenizer-demo__comp-dot"
                  :style="{ background: `var(--demo-token-color-${seg.colorIdx})` }"
                />
                <span>{{ seg.label }}</span>
                <em>{{ seg.count }}</em>
              </li>
            </ul>
          </div>

          <!-- Controls toolbar -->
          <div class="tokenizer-demo__toolbar">
            <div v-if="algorithmId === 'bpe'" class="tokenizer-demo__field">
              <span class="tokenizer-demo__field-label">词表</span>
              <div class="tokenizer-demo__segmented tokenizer-demo__segmented--mono" role="group" aria-label="BPE 词表">
                <button
                  v-for="enc in BPE_ENCODINGS"
                  :key="enc.id"
                  type="button"
                  :class="{ 'is-active': bpeEncodingId === enc.id }"
                  :aria-pressed="bpeEncodingId === enc.id"
                  :title="enc.hint"
                  :disabled="vocabLoading"
                  @click="bpeEncodingId = enc.id"
                >
                  {{ enc.id }}
                </button>
              </div>
              <span class="tokenizer-demo__bpe-hint">
                {{ bpeEncodingId === "cl100k_base" ? "GPT-4 · 100k" : "GPT-4o · 200k" }}
              </span>
            </div>

            <div v-if="viewMode !== 'ids'" class="tokenizer-demo__field">
              <span class="tokenizer-demo__field-label">着色</span>
              <div class="tokenizer-demo__segmented" role="group" aria-label="着色方式">
                <button
                  type="button"
                  :class="{ 'is-active': colorMode === 'boundary' }"
                  :aria-pressed="colorMode === 'boundary'"
                  title="相邻 token 交替着色，清晰呈现切分边界"
                  @click="colorMode = 'boundary'"
                >
                  按边界
                </button>
                <button
                  type="button"
                  :class="{ 'is-active': colorMode === 'kind' }"
                  :aria-pressed="colorMode === 'kind'"
                  title="按 token 语义类型（子词、标点、空白等）着色"
                  @click="colorMode = 'kind'"
                >
                  按类型
                </button>
              </div>
            </div>

            <button
              v-if="viewMode === 'text' && tokens.length"
              type="button"
              class="tokenizer-demo__toggle-chip"
              :class="{ 'is-active': showSpaceMarks }"
              :aria-pressed="showSpaceMarks"
              title="将普通空格显式标记为 ␣，便于观察前导空格是否并入 token"
              @click="showSpaceMarks = !showSpaceMarks"
            >
              显式空格 <code>␣</code>
            </button>

            <button
              v-if="viewMode === 'ids' && hasIds"
              type="button"
              class="tokenizer-demo__text-btn tokenizer-demo__copy"
              @click="copyIds"
            >
              {{ copied ? "已复制 JSON ✓" : "复制 ID 序列" }}
            </button>
          </div>

          <div v-if="vocabLoading" class="tokenizer-demo__loading" role="status" aria-live="polite">
            <span class="tokenizer-demo__loading-label">{{ vocabLoadLabel }}</span>
            <div
              class="tokenizer-demo__progress"
              role="progressbar"
              :aria-valuenow="vocabLoadProgress"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div class="tokenizer-demo__progress-bar" :style="{ width: `${vocabLoadProgress}%` }" />
            </div>
          </div>

          <!-- Token display stage -->
          <div class="tokenizer-demo__stage">
            <p v-if="error" class="tokenizer-demo__error" role="alert">{{ error }}</p>
            <div v-else-if="tokens.length === 0" class="tokenizer-demo__empty">
              <p v-if="vocabLoading">词表加载完成后将自动渲染切分结果。</p>
              <p v-else>在上方输入文本，或点击任意示例即可开始。</p>
            </div>

            <!-- Text flow view -->
            <div
              v-else-if="viewMode === 'text'"
              ref="streamRef"
              class="tokenizer-demo__flow"
              :class="{ 'tokenizer-demo__flow--gapped': algorithmId === 'wordpiece' }"
              tabindex="0"
              role="group"
              aria-label="Token 序列。使用左右方向键逐个浏览，Esc 取消固定。"
              @keydown="onStreamKey"
              @mouseleave="hoveredIndex = null"
            >
              <span
                v-for="(token, index) in visibleTokens"
                :key="index"
                class="tokenizer-demo__tok"
                :class="tokenClass(token, index)"
                :style="tokenStyle(token, index)"
                :data-tok="index"
                @mouseenter="hoveredIndex = index"
                @click="pinToken(index)"
              ><span v-if="isContinuation(token)" class="tokenizer-demo__tok-cont">##</span>{{ flowText(token) }}</span>
            </div>

            <!-- Chip view -->
            <div
              v-else-if="viewMode === 'chips'"
              ref="streamRef"
              class="tokenizer-demo__chips"
              tabindex="0"
              role="group"
              aria-label="Token 卡片。使用左右方向键逐个浏览，Esc 取消固定。"
              @keydown="onStreamKey"
              @mouseleave="hoveredIndex = null"
            >
              <span
                v-for="(token, index) in visibleTokens"
                :key="index"
                class="tokenizer-demo__chip"
                :class="tokenClass(token, index)"
                :style="tokenStyle(token, index)"
                :data-tok="index"
                @mouseenter="hoveredIndex = index"
                @click="pinToken(index)"
              >
                <span class="tokenizer-demo__chip-text"><span v-if="isContinuation(token)" class="tokenizer-demo__tok-cont">##</span>{{ chipText(token) }}</span>
                <span class="tokenizer-demo__chip-id">{{ token.id ?? "·" }}</span>
              </span>
            </div>

            <!-- ID array view -->
            <div
              v-else
              ref="streamRef"
              class="tokenizer-demo__ids"
              tabindex="0"
              role="group"
              aria-label="Token ID 序列。使用左右方向键逐个浏览，Esc 取消固定。"
              @keydown="onStreamKey"
              @mouseleave="hoveredIndex = null"
            >
              <template v-if="hasIds">
                <span class="tokenizer-demo__ids-bracket" aria-hidden="true">[</span>
                <template v-for="(token, index) in visibleTokens" :key="index">
                  <span
                    class="tokenizer-demo__id"
                    :class="tokenClass(token, index)"
                    :style="tokenStyle(token, index)"
                    :data-tok="index"
                    @mouseenter="hoveredIndex = index"
                    @click="pinToken(index)"
                  >{{ token.id ?? "null" }}</span><span
                    v-if="index < visibleTokens.length - 1"
                    class="tokenizer-demo__ids-sep"
                    aria-hidden="true"
                  >, </span>
                </template>
                <span class="tokenizer-demo__ids-bracket" aria-hidden="true">]</span>
              </template>
              <p v-else class="tokenizer-demo__ids-empty">
                {{ activeMeta.name }} 不依赖静态词表，因此没有整数 ID。真实模型会先建立词表，再把每个 token 映射为索引编号——切换到
                <button type="button" class="tokenizer-demo__inline-link" @click="selectAlgorithm('byte')">Byte</button>、
                <button type="button" class="tokenizer-demo__inline-link" @click="selectAlgorithm('bpe')">BPE</button> 或
                <button type="button" class="tokenizer-demo__inline-link" @click="selectAlgorithm('wordpiece')">WordPiece</button>
                查看真实 ID 序列。
              </p>
            </div>
          </div>

          <!-- Stage contextual footnotes -->
          <div v-if="truncated || (stats.partialUtf8 > 0 && viewMode !== 'ids')" class="tokenizer-demo__stage-notes">
            <p v-if="truncated" class="tokenizer-demo__hint">
              为保持渲染流畅，仅展示前 {{ DISPLAY_LIMIT.toLocaleString() }} / {{ stats.count.toLocaleString() }} 个 token；统计与算法对比基于全部文本。
            </p>
            <p v-if="stats.partialUtf8 > 0 && viewMode !== 'ids'" class="tokenizer-demo__hint">
              十六进制标签代表残缺的 UTF-8 字节碎片，需与相邻 token 拼接后才能还原为完整文字。
            </p>
          </div>

          <!-- Docked Token Microscope / Inspector Strip -->
          <div class="tokenizer-demo__microscope" aria-live="polite">
            <template v-if="inspected && activeIndex !== null">
              <div class="tokenizer-demo__micro-main">
                <div class="tokenizer-demo__micro-preview" :style="tokenStyle(inspected, activeIndex)">
                  <code>{{ visibleText(inspected) }}</code>
                </div>
                <div class="tokenizer-demo__micro-body">
                  <div class="tokenizer-demo__micro-head">
                    <span class="tokenizer-demo__micro-pos">
                      第 <strong>{{ activeIndex + 1 }}</strong> / {{ stats.count.toLocaleString() }} 个
                    </span>
                    <span v-if="pinnedIndex !== null" class="tokenizer-demo__micro-pin">
                      已固定
                      <button type="button" aria-label="取消固定" @click="pinnedIndex = null">×</button>
                    </span>
                  </div>
                  <dl class="tokenizer-demo__micro-facts">
                    <div>
                      <dt>ID</dt>
                      <dd>{{ inspected.id ?? "—" }}</dd>
                    </div>
                    <div>
                      <dt>类型</dt>
                      <dd>{{ TOKEN_KIND_LABELS[inspected.kind] }}</dd>
                    </div>
                    <div>
                      <dt>字符</dt>
                      <dd>{{ inspectedChars }}</dd>
                    </div>
                    <div>
                      <dt>字节</dt>
                      <dd>{{ inspectedBytes.length }}</dd>
                    </div>
                    <div class="tokenizer-demo__micro-bytes">
                      <dt>UTF-8</dt>
                      <dd>
                        <span
                          v-for="(b, bi) in inspectedBytes"
                          :key="bi"
                          class="tokenizer-demo__byte-pill"
                        >{{ b.toString(16).padStart(2, "0") }}</span>
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
              <p v-for="note in inspectNotes" :key="note" class="tokenizer-demo__micro-note">{{ note }}</p>
            </template>
            <div v-else class="tokenizer-demo__micro-idle">
              <span>悬停或点击任意 token，在此查看它的 ID、UTF-8 字节展开与切分原理解读。</span>
              <span class="tokenizer-demo__micro-keys">
                <kbd>点击</kbd> 固定 · <kbd>←</kbd><kbd>→</kbd> 逐个检视 · <kbd>Esc</kbd> 取消
              </span>
            </div>
          </div>
        </section>
      </div>

      <!-- ── Right Analytical Rail (2 Spacious Cards) ── -->
      <aside class="tokenizer-demo__side" aria-label="对比与明细">
        <section class="tokenizer-demo__card tokenizer-demo__compare" aria-labelledby="tokenizer-compare-title">
          <header class="tokenizer-demo__card-head">
            <h2 id="tokenizer-compare-title" class="tokenizer-demo__card-title">各算法 Token 数对比</h2>
            <button
              v-if="hasUnloadedVocabs"
              type="button"
              class="tokenizer-demo__text-btn"
              :disabled="vocabLoading || loadingAllVocabs"
              @click="loadAllForComparison"
            >
              {{ loadingAllVocabs ? "加载中…" : "补全全部词表" }}
            </button>
          </header>

          <ul class="tokenizer-demo__bars">
            <li v-for="row in compareRows" :key="row.meta.id">
              <button
                type="button"
                class="tokenizer-demo__bar"
                :class="{ 'is-active': row.meta.id === algorithmId, 'is-pending': row.count === null }"
                :disabled="vocabLoading"
                :title="row.count === null ? `点击切换到 ${row.meta.name} 并加载词表` : `切换到 ${row.meta.name}（平均 ${row.ratio} 字符 / token）`"
                @click="selectAlgorithm(row.meta.id)"
              >
                <span class="tokenizer-demo__bar-name">{{ row.label }}</span>
                <span class="tokenizer-demo__bar-track">
                  <span class="tokenizer-demo__bar-fill" :style="{ width: `${row.pct}%` }" />
                </span>
                <span class="tokenizer-demo__bar-value">
                  <template v-if="row.count === null">加载</template>
                  <template v-else>{{ row.count.toLocaleString() }}</template>
                </span>
              </button>
            </li>
          </ul>
          <p class="tokenizer-demo__compare-note">
            同一文本下柱条越短，压缩率越高、推理成本越省；点击任意一行可直接切换观察。
          </p>
        </section>

        <section class="tokenizer-demo__card tokenizer-demo__table-card" aria-labelledby="tokenizer-table-title">
          <header class="tokenizer-demo__card-head">
            <h2 id="tokenizer-table-title" class="tokenizer-demo__card-title">Token 明细表</h2>
            <span class="tokenizer-demo__card-meta">
              {{ stats.count > TABLE_LIMIT ? `前 ${TABLE_LIMIT} / ${stats.count.toLocaleString()}` : `${stats.count} 行` }}
            </span>
          </header>
          <div ref="tableScrollRef" class="tokenizer-demo__table-scroll">
            <table class="tokenizer-demo__table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Token</th>
                  <th scope="col">ID</th>
                  <th scope="col">UTF-8</th>
                </tr>
              </thead>
              <tbody @mouseleave="hoveredIndex = null">
                <tr
                  v-for="(token, index) in tableRows"
                  :key="index"
                  :data-token-row="index"
                  :class="{ 'is-active': activeIndex === index, 'is-pinned': pinnedIndex === index }"
                  @mouseenter="hoveredIndex = index"
                  @click="pinToken(index)"
                >
                  <td>{{ index + 1 }}</td>
                  <td><code :style="tokenStyle(token, index)">{{ visibleText(token) }}</code></td>
                  <td>{{ token.id ?? "—" }}</td>
                  <td class="tokenizer-demo__bytes">{{ bytesLabel(tokenBytesOf(token)) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </aside>
    </div>

    <!-- ── Learn Section ── -->
    <section class="tokenizer-demo__learn" aria-labelledby="tokenizer-learn-title">
      <div class="tokenizer-demo__learn-bar">
        <div class="tokenizer-demo__section-head">
          <h2 id="tokenizer-learn-title" class="tokenizer-demo__section-title">原理与直觉</h2>
          <p class="tokenizer-demo__section-note">先把握全局取舍，再阅读当前算法的切分轨迹与互动实验</p>
        </div>
        <div class="tokenizer-demo__learn-tabs" role="tablist" aria-label="切换算法说明">
          <button
            v-for="meta in TOKENIZER_META"
            :key="meta.id"
            type="button"
            role="tab"
            class="tokenizer-demo__learn-tab"
            :class="{ 'is-active': algorithmId === meta.id }"
            :aria-selected="algorithmId === meta.id"
            :disabled="vocabLoading && algorithmId !== meta.id"
            @click="selectAlgorithm(meta.id)"
          >
            {{ meta.name }}
          </button>
        </div>
      </div>

      <div class="tokenizer-demo__learn-grid">
        <article class="tokenizer-demo__primer">
          <p class="tokenizer-demo__eyebrow">Overview</p>
          <h3 class="tokenizer-demo__primer-title">为什么需要分词器</h3>
          <p>
            神经网络只能对数字做矩阵运算。分词器负责把连续文本切为离散 <strong>token</strong>，再查表映射为整数 ID，作为 Embedding 层的输入索引。
          </p>

          <!-- Clean Typographic Pipeline -->
          <ol class="tokenizer-demo__pipeline" aria-label="分词流水线四步">
            <li><span>文本</span><small>Text</small></li>
            <li><span>切分</span><small>Tokens</small></li>
            <li><span>查表</span><small>IDs</small></li>
            <li><span>向量</span><small>Embed</small></li>
          </ol>

          <p>切分粒度本质上是在<strong>词表大小</strong>与<strong>序列长度</strong>两端寻找甜点：</p>
          <table class="tokenizer-demo__primer-table">
            <thead>
              <tr>
                <th scope="col">粒度</th>
                <th scope="col">词表</th>
                <th scope="col">序列</th>
                <th scope="col">未登录词</th>
              </tr>
            </thead>
            <tbody>
              <tr :class="{ 'is-highlight': docMeta.tier === 'byte' }">
                <th scope="row">字节</th>
                <td>256</td>
                <td>最长</td>
                <td>不存在</td>
              </tr>
              <tr :class="{ 'is-highlight': docMeta.tier === 'char' }">
                <th scope="row">字符</th>
                <td>数千</td>
                <td>很长</td>
                <td>极罕见</td>
              </tr>
              <tr :class="{ 'is-highlight': docMeta.tier === 'subword' }">
                <th scope="row">子词</th>
                <td>3 万–20 万</td>
                <td>适中</td>
                <td>片段拼出</td>
              </tr>
              <tr :class="{ 'is-highlight': docMeta.tier === 'word' }">
                <th scope="row">单词</th>
                <td>无上限</td>
                <td>最短</td>
                <td>频繁</td>
              </tr>
            </tbody>
          </table>
          <p class="tokenizer-demo__primer-foot">
            高亮行随当前选中算法同步切换。现代大模型几乎全部落在<strong>子词</strong>甜点区：高频词整词编码，生僻词拆成可复用子词。
          </p>
        </article>

        <article class="tokenizer-demo__doc" aria-live="polite">
          <header class="tokenizer-demo__doc-head">
            <p class="tokenizer-demo__eyebrow">{{ docMeta.family }} · 当前算法</p>
            <h3 class="tokenizer-demo__doc-title">
              {{ docMeta.name }}<span>{{ docMeta.label }}</span>
            </h3>
            <dl class="tokenizer-demo__facts">
              <div>
                <dt>推理复杂度</dt>
                <dd>{{ docMeta.complexity }}</dd>
              </div>
              <div>
                <dt>词表规模</dt>
                <dd>{{ docMeta.vocab }}</dd>
              </div>
              <div>
                <dt>代表模型</dt>
                <dd>{{ docMeta.models }}</dd>
              </div>
            </dl>
          </header>
          <component
            :is="currentModule.Explanation"
            v-if="currentModule"
            @run-experiment="runExperiment"
          />
        </article>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { withBase } from "vitepress";
import "./tokenizer/tokenizer.css";
import type {
  BpeEncodingId,
  Token,
  TokenKind,
  TokenizerColorMode,
  TokenizerExperiment,
  TokenizerModule,
  TokenizerViewMode,
  VocabLoadProgress
} from "./tokenizer/types";
import { TOKENIZER_META, getTokenizerMeta, loadTokenizerModule } from "./tokenizer/registry";
import {
  SAMPLES,
  TOKEN_KIND_LABELS,
  bytesLabel,
  kindColorIndex,
  tokenBytesOf,
  tokenDisplay,
  utf8Length,
  visibleText
} from "./tokenizer/utils";

/** Cap DOM nodes so character/byte tokenization of very long text never freezes rendering. */
const DISPLAY_LIMIT = 1000;
const TABLE_LIMIT = 300;
const TOKENIZE_DEBOUNCE_MS = 180;
const INPUT_SOFT_LIMIT = 20000;
/** Boundary coloring cycles through 5 crisp, well-separated ink tones. */
const BOUNDARY_PALETTE = [1, 2, 3, 5, 0];

const VIEW_MODES: { id: TokenizerViewMode; label: string }[] = [
  { id: "text", label: "文本流" },
  { id: "chips", label: "卡片" },
  { id: "ids", label: "ID 序列" }
];

const BPE_ENCODINGS: { id: BpeEncodingId; hint: string }[] = [
  { id: "cl100k_base", hint: "约 10 万 token · GPT-3.5 / GPT-4" },
  { id: "o200k_base", hint: "约 20 万 token · GPT-4o 系列" }
];

const inputText = ref(SAMPLES[0].text);
const algorithmId = ref("character");
const bpeEncodingId = ref<BpeEncodingId>("cl100k_base");
const tokens = ref<Token[]>([]);
const vocabLoading = ref(false);
const loadingAllVocabs = ref(false);
const vocabLoadLabel = ref("");
const vocabLoadProgress = ref(0);
const error = ref("");
const hoveredIndex = ref<number | null>(null);
const pinnedIndex = ref<number | null>(null);
const viewMode = ref<TokenizerViewMode>("text");
const colorMode = ref<TokenizerColorMode>("boundary");
const showSpaceMarks = ref(false);
const experimentFlash = ref(false);
const workbenchRef = ref<HTMLElement | null>(null);
const tableScrollRef = ref<HTMLElement | null>(null);
const streamRef = ref<HTMLElement | null>(null);
const ready = ref(false);
const currentModule = ref<TokenizerModule | null>(null);
const readyVocab = ref<Set<string>>(new Set());
const loadedBpeEncoding = ref<BpeEncodingId | null>(null);
const compareCounts = ref<Record<string, number | null>>({});
const copied = ref(false);

let tokenizeRunId = 0;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let copiedTimer: ReturnType<typeof setTimeout> | null = null;
let flashTimer: ReturnType<typeof setTimeout> | null = null;

const activeIndex = computed(() => hoveredIndex.value ?? pinnedIndex.value);
const activeMeta = computed(() => getTokenizerMeta(algorithmId.value) ?? TOKENIZER_META[0]);
const docMeta = computed(
  () => getTokenizerMeta(currentModule.value?.meta.id ?? algorithmId.value) ?? activeMeta.value
);
const visibleTokens = computed(() => tokens.value.slice(0, DISPLAY_LIMIT));
const tableRows = computed(() => tokens.value.slice(0, TABLE_LIMIT));
const truncated = computed(() => tokens.value.length > DISPLAY_LIMIT);
const inputClipped = computed(() => inputText.value.length > INPUT_SOFT_LIMIT);
const activeSampleId = computed(
  () => SAMPLES.find((s) => s.text === inputText.value)?.id ?? null
);
const hasIds = computed(() => tokens.value.some((t) => t.id !== undefined));
const hasUnloadedVocabs = computed(() =>
  TOKENIZER_META.some((m) => m.needsVocab && !readyVocab.value.has(m.id))
);

const stats = computed(() => {
  const text = inputText.value;
  const count = tokens.value.length;
  const chars = [...text].length;
  const bytes = utf8Length(text);
  const partialUtf8 = tokens.value.filter((t) => t.partialUtf8).length;
  const unknown = tokens.value.filter((t) => t.kind === "special" && /UNK/i.test(t.text)).length;
  const oov = tokens.value.filter((t) => t.id === undefined && t.kind !== "space").length;
  const spaces = tokens.value.filter((t) => t.kind === "space").length;
  return {
    count,
    chars,
    bytes,
    partialUtf8,
    unknown,
    oov,
    spaces,
    spacePct: count > 0 ? `${Math.round((spaces / count) * 100)}%` : "—",
    ratio: count > 0 ? (chars / count).toFixed(2) : "—",
    bytesPerToken: count > 0 ? (bytes / count).toFixed(2) : "—"
  };
});

const extraStat = computed(() => {
  switch (algorithmId.value) {
    case "wordpiece":
      return { label: "[UNK] 未知数", value: stats.value.unknown, warn: stats.value.unknown > 0 };
    case "bpe":
    case "byte":
      return { label: "残缺字节", value: stats.value.partialUtf8, warn: stats.value.partialUtf8 > 0 };
    case "unigram":
      return { label: "单字回退", value: stats.value.oov, warn: stats.value.oov > 0 };
    default:
      return { label: "空白占比", value: stats.value.spacePct, warn: false };
  }
});

const compositionSegments = computed(() => {
  const total = tokens.value.length;
  if (total === 0) return [];
  const counts = new Map<TokenKind, number>();
  for (const t of tokens.value) {
    counts.set(t.kind, (counts.get(t.kind) ?? 0) + 1);
  }
  return (Object.keys(TOKEN_KIND_LABELS) as TokenKind[])
    .filter((k) => (counts.get(k) ?? 0) > 0)
    .map((kind) => {
      const count = counts.get(kind) ?? 0;
      return {
        kind,
        label: TOKEN_KIND_LABELS[kind],
        count,
        pct: (count / total) * 100,
        colorIdx: kindColorIndex(kind)
      };
    });
});

const compositionAria = computed(() =>
  compositionSegments.value
    .map((s) => `${s.label} ${s.count} 个（${Math.round(s.pct)}%）`)
    .join("，")
);

function cardCount(id: string): number | null {
  if (id === algorithmId.value) {
    return error.value || (vocabLoading.value && tokens.value.length === 0)
      ? null
      : tokens.value.length;
  }
  return compareCounts.value[id] ?? null;
}

const compareRows = computed(() => {
  const chars = stats.value.chars;
  const rows = TOKENIZER_META.map((meta) => {
    const isCurrent = meta.id === algorithmId.value;
    const count = cardCount(meta.id);
    const encoding =
      meta.id === "bpe" ? (isCurrent ? bpeEncodingId.value : loadedBpeEncoding.value) : null;
    const label = encoding ? `BPE · ${encoding.replace("_base", "")}` : meta.name;
    const ratio = count && count > 0 ? (chars / count).toFixed(2) : "—";
    return { meta, count, label, ratio };
  });
  const max = Math.max(1, ...rows.map((r) => r.count ?? 0));
  return rows.map((r) => ({ ...r, pct: r.count === null ? 0 : (r.count / max) * 100 }));
});

/* ── Inspector ── */
const inspected = computed(() =>
  activeIndex.value !== null ? tokens.value[activeIndex.value] ?? null : null
);
const inspectedBytes = computed(() => (inspected.value ? tokenBytesOf(inspected.value) : []));
const inspectedChars = computed(() => {
  const t = inspected.value;
  if (!t || t.partialUtf8) return "—";
  return [...(isContinuation(t) ? t.text.slice(2) : t.text)].length;
});
const inspectNotes = computed(() => {
  const t = inspected.value;
  if (!t) return [];
  const notes: string[] = [];
  const algo = algorithmId.value;
  if (t.partialUtf8) {
    notes.push("残缺 UTF-8 字节碎片：无法独立解码为字符，必须与相邻 token 拼接后才能还原。");
  }
  if (algo === "bpe" && /^ \S/.test(t.text)) {
    notes.push("前导空格已并入该 token：BPE 把「空格 + 单词」整体编码，因此「␣the」与「the」对应不同 ID。");
  }
  if (algo === "wordpiece" && isContinuation(t)) {
    notes.push("「##」代表词中续接片段（非词首），解码时会直接紧贴前一 token 拼接，不插入空格。");
  }
  if (algo === "wordpiece" && t.kind === "special") {
    notes.push("词表无法覆盖该词或符号，被整体替换为 [UNK]，原始字面信息不可逆丢失。");
  }
  if (algo === "unigram" && t.id === undefined && t.kind !== "space") {
    notes.push("未收录于演示迷你词表中，Viterbi 动态规划自动回退为单字符切分。");
  }
  if (algo === "byte" && inspectedBytes.value[0] >= 0x80) {
    notes.push("多字节 UTF-8 成分：常见汉字占 3 字节、Emoji 占 4 字节，因此在字节级被拆为多个 token。");
  }
  if (t.kind === "space" && notes.length === 0) {
    notes.push("空白字符同样占用 token；代码中的多层缩进或多余空行会直接推高序列长度。");
  }
  return notes;
});

/* ── Rendering helpers ── */
function isContinuation(token: Token) {
  return algorithmId.value === "wordpiece" && token.text.startsWith("##");
}

function flowText(token: Token): string {
  if (token.partialUtf8) return tokenDisplay(token);
  if (isContinuation(token)) return token.text.slice(2);
  let text = token.text || tokenDisplay(token);
  if (showSpaceMarks.value) {
    text = text.replace(/ /g, "␣");
  }
  return text.replace(/\n/g, "↵\n").replace(/\t/g, "⇥\t");
}

function chipText(token: Token): string {
  if (token.partialUtf8) return tokenDisplay(token);
  const raw = isContinuation(token) ? token.text.slice(2) : tokenDisplay(token);
  return raw.replace(/ /g, "␣").replace(/\n/g, "↵").replace(/\t/g, "⇥");
}

function tokenColorIndex(token: Token, index: number) {
  if (colorMode.value === "kind" && viewMode.value !== "ids") return kindColorIndex(token.kind);
  return BOUNDARY_PALETTE[index % BOUNDARY_PALETTE.length];
}

function tokenStyle(token: Token, index: number) {
  const c = tokenColorIndex(token, index);
  return {
    "--tok-color": `var(--demo-token-color-${c})`,
    "--tok-bg": `var(--demo-token-bg-${c})`
  };
}

function tokenClass(token: Token, index: number) {
  return {
    "is-active": activeIndex.value === index,
    "is-pinned": pinnedIndex.value === index,
    "is-hex": token.partialUtf8,
    "is-space": token.kind === "space",
    "is-special": token.kind === "special",
    "is-cont": isContinuation(token)
  };
}

/* ── Safe container-local scroll (never triggers outer page jump) ── */
function scrollChildInsideContainer(container: HTMLElement | null, child: HTMLElement | null) {
  if (!container || !child) return;
  const cRect = container.getBoundingClientRect();
  const elRect = child.getBoundingClientRect();
  const pad = 28;
  if (elRect.top < cRect.top + pad) {
    container.scrollTop += elRect.top - cRect.top - pad;
  } else if (elRect.bottom > cRect.bottom - pad) {
    container.scrollTop += elRect.bottom - cRect.bottom + pad;
  }
}

function syncTokenVisibility(index: number) {
  void nextTick(() => {
    scrollChildInsideContainer(
      streamRef.value,
      streamRef.value?.querySelector<HTMLElement>(`[data-tok="${index}"]`) ?? null
    );
    scrollChildInsideContainer(
      tableScrollRef.value,
      tableScrollRef.value?.querySelector<HTMLElement>(`tr[data-token-row="${index}"]`) ?? null
    );
  });
}

/* ── Tokenize pipeline ── */
function handleVocabProgress(progress: VocabLoadProgress) {
  vocabLoading.value = true;
  vocabLoadLabel.value = progress.message;
  vocabLoadProgress.value = progress.progress;
}

function clearVocabLoading() {
  vocabLoading.value = false;
  vocabLoadLabel.value = "";
  vocabLoadProgress.value = 0;
}

function buildInitOptions() {
  const onVocabProgress = (progress: VocabLoadProgress) => handleVocabProgress(progress);
  if (algorithmId.value === "bpe") return { bpeEncodingId: bpeEncodingId.value, onVocabProgress };
  if (algorithmId.value === "wordpiece") return { onVocabProgress };
  return undefined;
}

function tokenizeInput() {
  return inputText.value.length > INPUT_SOFT_LIMIT
    ? inputText.value.slice(0, INPUT_SOFT_LIMIT)
    : inputText.value;
}

async function countWith(id: string, text: string): Promise<number | null> {
  if (!text) return 0;
  if (id === "byte") return utf8Length(text);
  if (id === "character") return Array.from(text).length;
  const mod = await loadTokenizerModule(id);
  if (!mod) return null;
  const result = await mod.tokenize(text);
  return result.length;
}

async function updateComparison(text: string, runId: number) {
  const next: Record<string, number | null> = {};
  for (const meta of TOKENIZER_META) {
    if (meta.id === algorithmId.value) continue;
    if (meta.needsVocab && !readyVocab.value.has(meta.id)) {
      next[meta.id] = null;
      continue;
    }
    try {
      next[meta.id] = await countWith(meta.id, text);
    } catch {
      next[meta.id] = null;
    }
    if (runId !== tokenizeRunId) return;
  }
  compareCounts.value = next;
}

async function loadAllForComparison() {
  if (vocabLoading.value || loadingAllVocabs.value) return;
  loadingAllVocabs.value = true;
  const text = tokenizeInput();
  const runId = tokenizeRunId;
  try {
    for (const meta of TOKENIZER_META) {
      if (!meta.needsVocab || readyVocab.value.has(meta.id)) continue;
      const mod = await loadTokenizerModule(meta.id);
      if (!mod) continue;
      if (mod.init) {
        const opts =
          meta.id === "bpe"
            ? { bpeEncodingId: bpeEncodingId.value, onVocabProgress: handleVocabProgress }
            : { onVocabProgress: handleVocabProgress };
        await mod.init(opts);
      }
      readyVocab.value = new Set([...readyVocab.value, meta.id]);
      if (meta.id === "bpe") loadedBpeEncoding.value = bpeEncodingId.value;
    }
    clearVocabLoading();
    if (runId === tokenizeRunId) {
      await updateComparison(text, runId);
    }
  } catch (e) {
    clearVocabLoading();
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    loadingAllVocabs.value = false;
  }
}

async function runTokenize() {
  const mod = currentModule.value;
  if (!mod) return;

  const runId = ++tokenizeRunId;
  const text = tokenizeInput();
  const algo = algorithmId.value;
  error.value = "";

  try {
    if (mod.init) await mod.init(buildInitOptions());
    if (runId !== tokenizeRunId) return;

    const result = await mod.tokenize(text);
    if (runId !== tokenizeRunId) return;
    tokens.value = result;
    if (pinnedIndex.value !== null && pinnedIndex.value >= result.length) pinnedIndex.value = null;

    if (getTokenizerMeta(algo)?.needsVocab && !readyVocab.value.has(algo)) {
      readyVocab.value = new Set([...readyVocab.value, algo]);
    }
    if (algo === "bpe") loadedBpeEncoding.value = bpeEncodingId.value;
  } catch (e) {
    if (runId !== tokenizeRunId) return;
    error.value = e instanceof Error ? e.message : String(e);
    tokens.value = [];
  } finally {
    if (runId === tokenizeRunId) clearVocabLoading();
  }

  if (runId === tokenizeRunId) void updateComparison(text, runId);
}

function scheduleTokenize() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void runTokenize();
  }, TOKENIZE_DEBOUNCE_MS);
}

async function ensureModule() {
  const mod = await loadTokenizerModule(algorithmId.value);
  currentModule.value = mod ?? null;
  return mod;
}

/* ── User actions ── */
function selectAlgorithm(id: string) {
  if (vocabLoading.value || id === algorithmId.value) return;
  algorithmId.value = id;
}

function useSample(text: string) {
  inputText.value = text;
  pinnedIndex.value = null;
}

function clearInput() {
  inputText.value = "";
  pinnedIndex.value = null;
}

function runExperiment(exp: TokenizerExperiment) {
  if (exp.sampleId) {
    const sample = SAMPLES.find((s) => s.id === exp.sampleId);
    if (sample) inputText.value = sample.text;
  } else if (exp.text !== undefined) {
    inputText.value = exp.text;
  }
  if (exp.bpeEncodingId) bpeEncodingId.value = exp.bpeEncodingId;
  if (exp.viewMode) viewMode.value = exp.viewMode;
  if (exp.colorMode) colorMode.value = exp.colorMode;
  if (exp.algorithmId && exp.algorithmId !== algorithmId.value) {
    algorithmId.value = exp.algorithmId;
  } else if (ready.value) {
    if (debounceTimer) clearTimeout(debounceTimer);
    void runTokenize();
  }
  pinnedIndex.value = null;

  const el = workbenchRef.value;
  if (el) {
    const top = el.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }
  experimentFlash.value = true;
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => {
    experimentFlash.value = false;
  }, 900);
}

function pinToken(index: number) {
  pinnedIndex.value = pinnedIndex.value === index ? null : index;
  if (pinnedIndex.value !== null) syncTokenVisibility(pinnedIndex.value);
}

function onStreamKey(e: KeyboardEvent) {
  const total = visibleTokens.value.length;
  if (!total) return;
  if (e.key === "Escape") {
    pinnedIndex.value = null;
    return;
  }
  let next: number | null = null;
  const current = pinnedIndex.value;
  if (e.key === "ArrowRight" || e.key === "ArrowDown") {
    next = current === null ? 0 : Math.min(total - 1, current + 1);
  } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
    next = current === null ? total - 1 : Math.max(0, current - 1);
  } else if (e.key === "Home") {
    next = 0;
  } else if (e.key === "End") {
    next = total - 1;
  }
  if (next === null) return;
  e.preventDefault();
  hoveredIndex.value = null;
  pinnedIndex.value = next;
  syncTokenVisibility(next);
}

async function copyIds() {
  const ids = tokens.value.map((t) => t.id ?? null);
  try {
    await navigator.clipboard.writeText(JSON.stringify(ids));
    copied.value = true;
    if (copiedTimer) clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => {
      copied.value = false;
    }, 1600);
  } catch {
    /* clipboard unavailable — ignore */
  }
}

onMounted(async () => {
  await ensureModule();
  ready.value = true;
  await runTokenize();
});

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer);
  if (copiedTimer) clearTimeout(copiedTimer);
  if (flashTimer) clearTimeout(flashTimer);
});

watch(algorithmId, async () => {
  tokenizeRunId += 1;
  if (debounceTimer) clearTimeout(debounceTimer);
  pinnedIndex.value = null;
  hoveredIndex.value = null;
  await ensureModule();
  if (!ready.value) return;
  await runTokenize();
});

watch([inputText, bpeEncodingId], () => {
  if (!ready.value) return;
  scheduleTokenize();
});
</script>
