<script setup lang="ts">
import type { TokenizerExperiment } from "./types";

const emit = defineEmits<{
  runExperiment: [experiment: TokenizerExperiment];
}>();
</script>

<template>
  <div class="tokenizer-doc">
    <p class="tokenizer-doc__lead">
      BPE（Byte Pair Encoding）是 GPT 系列采用的子词算法。训练阶段，它从单字节出发，自底向上反复合并语料中最常相邻的符号对，直到词表达到目标规模；推理阶段，再按学到的合并优先级（rank）把输入逐步归并成 token。
    </p>

    <h4>合并轨迹图解</h4>
    <figure class="tokenizer-trace" aria-label="BPE 字节对逐步合并示例">
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">初始字节</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill is-muted"><code>␣</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>t</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>o</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>k</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>e</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>n</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>i</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>z</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>e</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>r</code></span>
        </div>
      </div>
      <div class="tokenizer-trace__arrow" aria-hidden="true">↓ 按最高优先级（最小 rank）迭代合并相邻符号对</div>
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">中间归并</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill"><code>␣to</code></span>
          <span class="tokenizer-trace__pill"><code>ken</code></span>
          <span class="tokenizer-trace__pill"><code>iz</code></span>
          <span class="tokenizer-trace__pill"><code>er</code></span>
        </div>
      </div>
      <div class="tokenizer-trace__arrow" aria-hidden="true">↓ 继续合并直至词表内无可用规则</div>
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">最终 Token</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill is-accent"><code>␣token</code><em>前导空格并入词首</em></span>
          <span class="tokenizer-trace__pill is-accent"><code>izer</code><em>高频后缀子词</em></span>
        </div>
      </div>
      <figcaption class="tokenizer-trace__caption">
        注意前导空格会被预切分正则并入其后的单词，因此 <code>␣token</code> 与句首的 <code>token</code> 拥有完全不同的 ID。
      </figcaption>
    </figure>

    <h4>编码四步</h4>
    <ol class="tokenizer-doc__steps">
      <li>
        <strong>预切分</strong>：用正则把文本切成单词、数字、标点等独立片段，防止跨词界误合并；空格通常并入紧随其后的单词。
      </li>
      <li><strong>转字节</strong>：每个片段编码为 UTF-8 字节序列（byte-level 设计彻底消除未登录词）。</li>
      <li><strong>迭代合并</strong>：在片段内反复寻找 rank 最高（编号最小）的相邻符号对并合并，直至无法再合并。</li>
      <li><strong>查表映射</strong>：把每个最终符号映射为整数 ID，送入模型的 Embedding 矩阵。</li>
    </ol>

    <h4>两套真实词表</h4>
    <div class="tokenizer-doc__compare-cards">
      <div class="tokenizer-doc__mini-card">
        <span class="tokenizer-doc__mini-code">cl100k_base</span>
        <strong>约 10 万 token · GPT-3.5 / GPT-4</strong>
        <p>英文与代码表现优异，但许多常用汉字尚未收录为完整 token，常被拆成多个 UTF-8 字节碎片。</p>
      </div>
      <div class="tokenizer-doc__mini-card">
        <span class="tokenizer-doc__mini-code">o200k_base</span>
        <strong>约 20 万 token · GPT-4o 系列</strong>
        <p>词表翻倍并大幅扩充多语言与代码词条，中文与非英语文本的 token 消耗显著下降。</p>
      </div>
    </div>
    <p>
      本 Demo 通过 <code>js-tiktoken</code> 在浏览器本地运行与 OpenAI 完全一致的词表，首次切换时按需下载对应 rank 文件。
    </p>

    <aside class="tokenizer-doc__try">
      <div class="tokenizer-doc__try-head">
        <strong>互动实验</strong>
        <div class="tokenizer-doc__try-actions">
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'bpe', bpeEncodingId: 'cl100k_base', sampleId: 'mixed', viewMode: 'text' })"
          >
            cl100k 看汉字字节碎片 ↑
          </button>
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'bpe', bpeEncodingId: 'o200k_base', sampleId: 'mixed', viewMode: 'text' })"
          >
            切到 o200k 对比压缩率 ↑
          </button>
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'bpe', bpeEncodingId: 'o200k_base', sampleId: 'numbers', viewMode: 'chips' })"
          >
            观察多位数切分怪象 ↑
          </button>
        </div>
      </div>
      <p>
        先用 <code>cl100k_base</code> 查看「中英混排」，再切到 <code>o200k_base</code> 观察 token 总数与残缺字节数骤降；也可载入「数字与算术」，看看长整数如何被截成不规则片段。
      </p>
    </aside>

    <div class="tokenizer-doc__pros-cons">
      <section class="tokenizer-doc__pros">
        <h4>优点</h4>
        <ul>
          <li>词表规模精确可控，在词表体积与序列长度之间平衡极佳。</li>
          <li>byte-level 设计保证任意文本、代码与表情均可无损编码。</li>
          <li>与 GPT 生态完全一致，可直接用于估算 API 计费与上下文窗口。</li>
        </ul>
      </section>
      <section class="tokenizer-doc__cons">
        <h4>局限</h4>
        <ul>
          <li>纯统计频率驱动，切分未必符合人类语言学直觉（长数字常被不规则拆开）。</li>
          <li>同一单词有无前导空格对应不同 ID，对提示词边界敏感。</li>
          <li>低资源语言容易被切得更碎，隐性推高推理与账单成本。</li>
        </ul>
      </section>
    </div>

    <h4>延伸阅读</h4>
    <ul class="tokenizer-doc__refs">
      <li>
        <a href="https://arxiv.org/abs/1508.07909" target="_blank" rel="noopener noreferrer">
          Sennrich et al. 2016 — Neural Machine Translation of Rare Words with Subword Units
        </a>
      </li>
      <li>
        <a
          href="https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf"
          target="_blank"
          rel="noopener noreferrer"
        >
          Radford et al. 2019 — GPT-2 Technical Report
        </a>
      </li>
      <li>
        <a href="https://github.com/openai/tiktoken" target="_blank" rel="noopener noreferrer">OpenAI — tiktoken</a>
      </li>
      <li>
        <a href="https://platform.openai.com/tokenizer" target="_blank" rel="noopener noreferrer">
          OpenAI — Tokenizer Playground
        </a>
      </li>
    </ul>
  </div>
</template>
