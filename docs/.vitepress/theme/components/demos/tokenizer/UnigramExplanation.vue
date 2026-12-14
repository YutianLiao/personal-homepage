<script setup lang="ts">
import type { TokenizerExperiment } from "./types";

const emit = defineEmits<{
  runExperiment: [experiment: TokenizerExperiment];
}>();
</script>

<template>
  <div class="tokenizer-doc">
    <p class="tokenizer-doc__lead">
      Unigram 语言模型把分词建模为全局概率最优问题：假设词表中每个子词 <em>x</em> 独立出现且带有概率 <em>p</em>(<em>x</em>)，一种切分的概率即各子词概率之积。推理时通过动态规划找出概率最大的切分路径。T5、ALBERT、XLNet 等模型借助 SentencePiece 采用这一思路。
    </p>

    <div class="tokenizer-doc__formula" role="math" aria-label="P(x1 到 xk) 等于 p(xi) 的连乘，取使其最大的切分">
      <span><i>P</i>(<i>x</i><sub>1</sub>, <i>x</i><sub>2</sub>, …, <i>x</i><sub><i>k</i></sub>) = ∏<sub><i>i</i>=1</sub><sup><i>k</i></sup> <i>p</i>(<i>x</i><sub><i>i</i></sub>)</span>
      <span class="tokenizer-doc__formula-sep" aria-hidden="true">⇒</span>
      <span><i>x</i>* = argmax ∑ log <i>p</i>(<i>x</i><sub><i>i</i></sub>)</span>
    </div>

    <h4>Viterbi 路径竞争图解</h4>
    <figure class="tokenizer-trace" aria-label="Unigram 对 slave-owners 两条候选切分路径的对数概率比较">
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">路径 A（胜出）</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill is-accent"><code>slave-owners</code><em>−2.0</em></span>
          <span class="tokenizer-trace__score is-win">总对数概率 = <strong>−2.0</strong></span>
        </div>
      </div>
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">路径 B（淘汰）</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill is-muted"><code>slave</code><em>−1.8</em></span>
          <span class="tokenizer-trace__pill is-muted"><code>-</code><em>−3.4</em></span>
          <span class="tokenizer-trace__pill is-muted"><code>owners</code><em>−2.0</em></span>
          <span class="tokenizer-trace__score">总对数概率 = <strong>−7.2</strong></span>
        </div>
      </div>
      <figcaption class="tokenizer-trace__caption">
        Viterbi 在所有合法路径中比较对数概率之和；由于 −2.0 &gt; −7.2，连字符复合词被整体保留为一个 token。
      </figcaption>
    </figure>

    <h4>训练：自上而下 EM 剪枝</h4>
    <ol class="tokenizer-doc__steps">
      <li>从语料初始化一个超大的候选子词集合，并始终保留全部单字符，确保任何输入皆可切分。</li>
      <li>使用 EM 算法在语料上估计每个候选子词的概率分布。</li>
      <li>衡量移除每个子词会导致语料总似然下降多少，剔除损失最小的 10%–20% 子词。</li>
      <li>循环第 2–3 步，直至词表收缩到预设目标规模（如 32k）。</li>
    </ol>

    <h4>推理：Viterbi 动态规划</h4>
    <p>
      令 <code>dp[j]</code> 表示覆盖前 <em>j</em> 个字符的最大对数概率，转移方程为
      <code>dp[j] = max<sub>i &lt; j</sub> (dp[i] + log p(text[i:j]))</code>，回溯指针即可得到全局最优切分，时间复杂度约为
      O(<em>n</em> · <em>L</em>)（<em>L</em> 为最长子词长度）。
    </p>
    <p>
      说明：本 Demo 内置一份精简教学词表（围绕「英文演讲」构造，含 30 余个子词及单字符回退），用于零延迟直观演示 Viterbi 决策过程，不代表完整多语言 SentencePiece 词表。
    </p>

    <aside class="tokenizer-doc__try">
      <div class="tokenizer-doc__try-head">
        <strong>互动实验</strong>
        <div class="tokenizer-doc__try-actions">
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'unigram', sampleId: 'speech', viewMode: 'chips' })"
          >
            载入「英文演讲」看整词选中 ↑
          </button>
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'unigram', text: 'the sons of former slave owners and slave-owners will sit down together', viewMode: 'chips' })"
          >
            对比 slave owners 与 slave-owners ↑
          </button>
        </div>
      </div>
      <p>
        点击第二个实验按钮，在同一句话中并排观察 <code>slave owners</code>（空格分开）与 <code>slave-owners</code>（整体保留）的 Viterbi 切分结果。
      </p>
    </aside>

    <div class="tokenizer-doc__pros-cons">
      <section class="tokenizer-doc__pros">
        <h4>优点</h4>
        <ul>
          <li>用统一的概率目标贯穿训练与推理，词表质量有明确数学刻画。</li>
          <li>天然支持多候选采样（Subword Regularization），增强模型抗噪能力。</li>
          <li>与语言无关的 SentencePiece 结合后，多语言覆盖表现稳健。</li>
        </ul>
      </section>
      <section class="tokenizer-doc__cons">
        <h4>局限</h4>
        <ul>
          <li>训练阶段需要多轮 EM 迭代与剪枝，构建耗时高于 BPE。</li>
          <li>推理需维护完整概率表并运行动态规划，实现略复杂。</li>
          <li>词表分布高度依赖训练语料的领域与语种配比。</li>
        </ul>
      </section>
    </div>

    <h4>延伸阅读</h4>
    <ul class="tokenizer-doc__refs">
      <li>
        <a href="https://arxiv.org/abs/1804.10959" target="_blank" rel="noopener noreferrer">
          Kudo 2018 — Subword Regularization（Unigram LM）
        </a>
      </li>
      <li>
        <a href="https://arxiv.org/abs/1808.06226" target="_blank" rel="noopener noreferrer">
          Kudo &amp; Richardson 2018 — SentencePiece
        </a>
      </li>
      <li>
        <a href="https://github.com/google/sentencepiece" target="_blank" rel="noopener noreferrer">
          Google — SentencePiece
        </a>
      </li>
    </ul>
  </div>
</template>
