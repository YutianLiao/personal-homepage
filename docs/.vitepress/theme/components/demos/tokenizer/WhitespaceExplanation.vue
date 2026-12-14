<script setup lang="ts">
import type { TokenizerExperiment } from "./types";

const emit = defineEmits<{
  runExperiment: [experiment: TokenizerExperiment];
}>();
</script>

<template>
  <div class="tokenizer-doc">
    <p class="tokenizer-doc__lead">
      空格分词是最符合直觉的词级基线：只要遇到空格、制表符或换行就断开。它不依赖词表，也不做形态分析，正是理解「为什么现代大模型必须转向子词算法」的最佳起点。
    </p>

    <h4>边界失效图解</h4>
    <figure class="tokenizer-trace" aria-label="Whitespace 标点粘连与中文无空格失效示例">
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">英文标点粘连</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill"><code>one</code></span>
          <span class="tokenizer-trace__pill is-muted"><code>␣</code></span>
          <span class="tokenizer-trace__pill is-warn"><code>day...</code><em>标点粘连成新词</em></span>
        </div>
      </div>
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">中文无空格</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill is-warn"><code>大语言模型通过</code><em>整段沦为单个巨型 Token</em></span>
          <span class="tokenizer-trace__pill is-muted"><code>␣</code></span>
          <span class="tokenizer-trace__pill"><code>Subword</code></span>
        </div>
      </div>
      <figcaption class="tokenizer-trace__caption">
        <code>day</code>、<code>day.</code>、<code>day...</code> 会被迫占据三条独立词条，而无空格语言更会令词表瞬间爆炸。
      </figcaption>
    </figure>

    <h4>工作原理</h4>
    <ol class="tokenizer-doc__steps">
      <li>从左到右扫描输入文本，用正则 <code>\s+</code> 匹配所有连续空白段。</li>
      <li>相邻空白之间的非空白字符整体归并为一个词级 token。</li>
      <li>空白段本身也保留为独立 token，确保按顺序拼接所有 token 能无损还原原文缩进与换行。</li>
    </ol>

    <aside class="tokenizer-doc__try">
      <div class="tokenizer-doc__try-head">
        <strong>互动实验</strong>
        <div class="tokenizer-doc__try-actions">
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'whitespace', sampleId: 'mixed', viewMode: 'chips' })"
          >
            载入「中英混排」看整句粘连 ↑
          </button>
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'whitespace', sampleId: 'speech', viewMode: 'text' })"
          >
            载入「英文演讲」看标点粘连 ↑
          </button>
        </div>
      </div>
      <p>
        观察「中英混排」中整句中文如何塌缩为寥寥几个超长 token，再切回「英文演讲」留意 <code>day...</code> 与 <code>brotherhood.</code>。
      </p>
    </aside>

    <div class="tokenizer-doc__pros-cons">
      <section class="tokenizer-doc__pros">
        <h4>优点</h4>
        <ul>
          <li>实现极简、严格 O(<em>n</em>) 线性时间，结果高度直观可解释。</li>
          <li>无需语料训练，不依赖任何外部词表。</li>
        </ul>
      </section>
      <section class="tokenizer-doc__cons">
        <h4>局限</h4>
        <ul>
          <li>标点与单词紧粘在一起，<code>hello!</code> 与 <code>hello</code> 无法共享表示。</li>
          <li>对中文、日文、泰文等不以空格分词的语言几乎完全失效。</li>
          <li>若直接建词表，词表规模随语料无限膨胀，未登录词（OOV）频发。</li>
        </ul>
      </section>
    </div>

    <h4>延伸阅读</h4>
    <ul class="tokenizer-doc__refs">
      <li>
        <a href="https://web.stanford.edu/~jurafsky/slp3/" target="_blank" rel="noopener noreferrer">
          Jurafsky &amp; Martin — Speech and Language Processing, Ch. 2
        </a>
      </li>
      <li>
        <a href="https://en.wikipedia.org/wiki/Lexical_analysis#Tokenization" target="_blank" rel="noopener noreferrer">
          Wikipedia — Lexical Analysis: Tokenization
        </a>
      </li>
    </ul>
  </div>
</template>
