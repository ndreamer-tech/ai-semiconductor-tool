import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, Cpu, Database, Activity, AlertTriangle, TrendingUp, Factory, Server, Zap, Network, MemoryStick, Package, ArrowRight } from "lucide-react";

const chainDefinitions = {
  capex: { label: "자본/CAPEX", icon: Server, description: "빅테크 투자 지속 여부" },
  fabless: { label: "설계/IP/ASIC", icon: Cpu, description: "추론·자체칩 확산 여부" },
  foundry: { label: "파운드리/패키징", icon: Factory, description: "CoWoS·선단공정 병목" },
  memory: { label: "HBM/DRAM/NAND", icon: MemoryStick, description: "메모리 업황 및 세대 전환" },
  network: { label: "네트워크/광통신", icon: Network, description: "GPU 연결 병목과 증설" },
  power: { label: "전력/냉각", icon: Zap, description: "데이터센터 전력 인프라" },
  substrate: { label: "기판/테스트", icon: Package, description: "FC-BGA·유리기판·테스트소켓" },
};

const stageFlow = [
  { key: "gpu", label: "GPU/AI 인프라", dependsOn: [] },
  { key: "hbm", label: "HBM/메모리", dependsOn: ["gpu"] },
  { key: "packaging", label: "패키징/CoWoS", dependsOn: ["gpu", "hbm"] },
  { key: "network", label: "네트워크/광통신", dependsOn: ["gpu"] },
  { key: "power", label: "전력/냉각", dependsOn: ["gpu", "network"] },
  { key: "asic", label: "ASIC/IP", dependsOn: ["gpu"] },
  { key: "nand", label: "eSSD/NAND", dependsOn: ["asic", "gpu"] },
  { key: "ondevice", label: "온디바이스/기판/테스트", dependsOn: ["asic", "nand"] },
];

const scoringGuide = {
  veryPositive: { label: "강한 긍정", value: 2 },
  positive: { label: "긍정", value: 1 },
  neutral: { label: "중립", value: 0 },
  negative: { label: "부정", value: -1 },
  veryNegative: { label: "강한 부정", value: -2 },
};

const starterSignals = [
  {
    id: 1,
    title: "M7 빅테크 CAPEX 상향",
    source: "실적콜 / 기사",
    text: "메타, 마이크로소프트 등 주요 빅테크가 AI 데이터센터 CAPEX를 상향하거나 유지한다고 발표.",
    chain: "capex",
    timing: "선행",
    signalType: "수요지속",
    score: 2,
    confidence: 90,
    importance: 5,
  },
  {
    id: 2,
    title: "HBM 공급 부족 지속",
    source: "업계 기사",
    text: "HBM 공급이 수요를 따라가지 못한다는 보도와 함께 고부가 메모리 비중 확대가 언급됨.",
    chain: "memory",
    timing: "현재",
    signalType: "병목",
    score: 2,
    confidence: 85,
    importance: 5,
  },
  {
    id: 3,
    title: "CoWoS 패키징 캐파 증설",
    source: "파운드리 기사",
    text: "TSMC와 후공정 관련 증설 기사 증가. 패키징 병목 완화 기대와 동시에 장비 수요 지속.",
    chain: "foundry",
    timing: "현재",
    signalType: "병목/완화",
    score: 1,
    confidence: 80,
    importance: 4,
  },
  {
    id: 4,
    title: "ASIC 자체칩 수주 확대",
    source: "브로드컴/마벨/디자인하우스 기사",
    text: "빅테크들의 자체칩 개발과 ASIC 수주 확대가 반복 언급됨.",
    chain: "fabless",
    timing: "선행",
    signalType: "기술전환",
    score: 2,
    confidence: 82,
    importance: 4,
  },
  {
    id: 5,
    title: "전력/냉각 병목 부각",
    source: "데이터센터 기사",
    text: "데이터센터 구축 속도가 빨라지며 변압기, 전력망, 냉각 솔루션이 병목으로 부각됨.",
    chain: "power",
    timing: "선행",
    signalType: "새병목",
    score: 1,
    confidence: 78,
    importance: 4,
  },
  {
    id: 6,
    title: "AI PC/온디바이스 초기 신호",
    source: "PC 출하/제품 발표 기사",
    text: "AI PC와 온디바이스 AI가 늘어나며 테스트소켓/기판/저전력 메모리 관련 관심이 증가.",
    chain: "substrate",
    timing: "선행",
    signalType: "초기확산",
    score: 1,
    confidence: 70,
    importance: 3,
  },
  {
    id: 7,
    title: "eSSD/NAND 수요 회복 조짐",
    source: "메모리 기사",
    text: "고용량 eSSD 수요 증가와 NAND 업황 반등 기대가 언급됨.",
    chain: "memory",
    timing: "선행",
    signalType: "회복",
    score: 1,
    confidence: 72,
    importance: 3,
  },
];

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function timingWeight(timing) {
  if (timing === "선행") return 1.2;
  if (timing === "현재") return 1.0;
  return 0.8;
}

function signalBadgeColor(score) {
  if (score >= 2) return "bg-green-100 text-green-700";
  if (score === 1) return "bg-emerald-100 text-emerald-700";
  if (score === 0) return "bg-slate-100 text-slate-700";
  if (score === -1) return "bg-amber-100 text-amber-700";
  return "bg-red-100 text-red-700";
}

function computeChainScores(signals) {
  const scores = {};
  Object.keys(chainDefinitions).forEach((key) => {
    scores[key] = { raw: 0, normalized: 50, count: 0, positiveCount: 0, negativeCount: 0 };
  });

  signals.forEach((s) => {
    const weighted = s.score * timingWeight(s.timing) * (s.importance / 3) * (s.confidence / 100);
    scores[s.chain].raw += weighted;
    scores[s.chain].count += 1;
    if (s.score > 0) scores[s.chain].positiveCount += 1;
    if (s.score < 0) scores[s.chain].negativeCount += 1;
  });

  Object.keys(scores).forEach((key) => {
    const normalized = clamp(50 + scores[key].raw * 10, 0, 100);
    scores[key].normalized = Math.round(normalized);
  });

  return scores;
}

function computeMacroInterpretation(chainScores) {
  const capex = chainScores.capex.normalized;
  const fabless = chainScores.fabless.normalized;
  const foundry = chainScores.foundry.normalized;
  const memory = chainScores.memory.normalized;
  const network = chainScores.network.normalized;
  const power = chainScores.power.normalized;
  const substrate = chainScores.substrate.normalized;

  const infraAvg = Math.round((capex + foundry + memory + network + power) / 5);
  const nextAvg = Math.round((fabless + substrate + memory) / 3);

  let regime = "중립";
  if (capex >= 65 && memory >= 65 && foundry >= 60) regime = "AI 인프라 강세 지속";
  else if (capex >= 60 && fabless >= 60) regime = "학습 → 추론 전환기";
  else if (capex < 50 && foundry < 50 && memory < 50) regime = "업황 둔화/경계";
  else regime = "확산 초기/혼조";

  const futureCandidates = [
    { name: "ASIC/IP", score: fabless },
    { name: "전력/냉각", score: power },
    { name: "기판/테스트", score: substrate },
    { name: "HBM/NAND", score: memory },
    { name: "네트워크/광통신", score: network },
  ].sort((a, b) => b.score - a.score);

  const risks = [];
  if (capex < 55) risks.push("빅테크 CAPEX 둔화 가능성");
  if (memory < 55) risks.push("메모리 사이클 탄력 약화");
  if (foundry < 55) risks.push("패키징/선단공정 모멘텀 약화");
  if (power < 50 && network < 50) risks.push("인프라 확산 신호 약함");
  if (risks.length === 0) risks.push("아직 뚜렷한 약세 리스크는 제한적");

  return {
    regime,
    infraAvg,
    nextAvg,
    futureCandidates: futureCandidates.slice(0, 3),
    risks,
  };
}

function computeStageMap(chainScores) {
  const stageSignalMap = {
    gpu: Math.round((chainScores.capex.normalized + chainScores.foundry.normalized) / 2),
    hbm: chainScores.memory.normalized,
    packaging: chainScores.foundry.normalized,
    network: chainScores.network.normalized,
    power: chainScores.power.normalized,
    asic: chainScores.fabless.normalized,
    nand: Math.round((chainScores.memory.normalized + chainScores.fabless.normalized) / 2),
    ondevice: chainScores.substrate.normalized,
  };

  const activeStage = Object.entries(stageSignalMap).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "gpu";
  return { stageSignalMap, activeStage };
}

export default function AISemiconductorCycleTool() {
  const [signals, setSignals] = useState(starterSignals);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState({
    title: "",
    source: "",
    text: "",
    chain: "capex",
    timing: "선행",
    signalType: "",
    score: 1,
    confidence: 75,
    importance: 3,
  });

  const filteredSignals = useMemo(() => {
    if (!query.trim()) return signals;
    const q = query.toLowerCase();
    return signals.filter((s) =>
      [s.title, s.source, s.text, s.chain, s.timing, s.signalType].join(" ").toLowerCase().includes(q)
    );
  }, [signals, query]);

  const chainScores = useMemo(() => computeChainScores(signals), [signals]);
  const interpretation = useMemo(() => computeMacroInterpretation(chainScores), [chainScores]);
  const stageMap = useMemo(() => computeStageMap(chainScores), [chainScores]);

  const orderedChainScores = useMemo(() => {
    return Object.entries(chainScores)
      .map(([key, value]) => ({ key, ...value, ...chainDefinitions[key] }))
      .sort((a, b) => b.normalized - a.normalized);
  }, [chainScores]);

  const topNow = orderedChainScores.slice(0, 3);
  const weakNow = [...orderedChainScores].sort((a, b) => a.normalized - b.normalized).slice(0, 2);

  function addSignal() {
    if (!draft.title.trim() || !draft.text.trim()) return;
    setSignals((prev) => [
      {
        id: Date.now(),
        title: draft.title.trim(),
        source: draft.source.trim() || "수동입력",
        text: draft.text.trim(),
        chain: draft.chain,
        timing: draft.timing,
        signalType: draft.signalType.trim() || "기타",
        score: Number(draft.score),
        confidence: Number(draft.confidence),
        importance: Number(draft.importance),
      },
      ...prev,
    ]);
    setDraft({
      title: "",
      source: "",
      text: "",
      chain: "capex",
      timing: "선행",
      signalType: "",
      score: 1,
      confidence: 75,
      importance: 3,
    });
  }

  function removeSignal(id) {
    setSignals((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid gap-4 md:grid-cols-[1.5fr_1fr]"
        >
          <Card className="rounded-2xl shadow-sm border-0">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white p-3 shadow-sm border">
                  <Cpu className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-2xl">AI 반도체 업황 판단 툴</CardTitle>
                  <p className="text-sm text-slate-600 mt-1">
                    뉴스·IR·기사 내용을 수동 입력해 밸류체인별 업황과 다음 국면 후보를 점검하는 MVP
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl bg-slate-100 p-4">
                  <p className="text-sm text-slate-500">현재 국면</p>
                  <p className="mt-2 text-xl font-semibold">{interpretation.regime}</p>
                </div>
                <div className="rounded-2xl bg-slate-100 p-4">
                  <p className="text-sm text-slate-500">인프라 강도</p>
                  <p className="mt-2 text-xl font-semibold">{interpretation.infraAvg} / 100</p>
                </div>
                <div className="rounded-2xl bg-slate-100 p-4">
                  <p className="text-sm text-slate-500">다음 국면 준비도</p>
                  <p className="mt-2 text-xl font-semibold">{interpretation.nextAvg} / 100</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm border-0">
            <CardHeader>
              <CardTitle className="text-lg">핵심 판단 요약</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="font-medium">가장 강한 영역</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {topNow.map((item) => (
                    <Badge key={item.key} className="rounded-xl">{item.label} {item.normalized}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-medium">다음 후보</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {interpretation.futureCandidates.map((item) => (
                    <Badge variant="secondary" key={item.name} className="rounded-xl">
                      {item.name} {item.score}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-medium">약한 영역</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {weakNow.map((item) => (
                    <Badge variant="outline" key={item.key} className="rounded-xl">
                      {item.label} {item.normalized}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 rounded-2xl">
            <TabsTrigger value="dashboard">대시보드</TabsTrigger>
            <TabsTrigger value="stage">국면 지도</TabsTrigger>
            <TabsTrigger value="signals">시그널 입력</TabsTrigger>
            <TabsTrigger value="framework">판단 프레임</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid gap-4 lg:grid-cols-3">
              {orderedChainScores.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.div key={item.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <Card className="rounded-2xl border-0 shadow-sm h-full">
                      <CardContent className="p-5 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <div className="rounded-xl bg-slate-100 p-2"><Icon className="h-4 w-4" /></div>
                              <p className="font-semibold">{item.label}</p>
                            </div>
                            <p className="text-sm text-slate-500 mt-2">{item.description}</p>
                          </div>
                          <Badge className="rounded-xl">{item.normalized}</Badge>
                        </div>
                        <Progress value={item.normalized} className="h-2" />
                        <div className="grid grid-cols-3 gap-2 text-center text-sm">
                          <div className="rounded-xl bg-slate-100 p-2">
                            <p className="text-slate-500">시그널</p>
                            <p className="font-semibold">{item.count}</p>
                          </div>
                          <div className="rounded-xl bg-slate-100 p-2">
                            <p className="text-slate-500">긍정</p>
                            <p className="font-semibold">{item.positiveCount}</p>
                          </div>
                          <div className="rounded-xl bg-slate-100 p-2">
                            <p className="text-slate-500">부정</p>
                            <p className="font-semibold">{item.negativeCount}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <Card className="rounded-2xl border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">리스크 / 확인 포인트</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {interpretation.risks.map((risk, idx) => (
                    <div key={idx} className="flex items-start gap-3 rounded-2xl bg-slate-100 p-4">
                      <AlertTriangle className="h-4 w-4 mt-1" />
                      <p className="text-sm">{risk}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="rounded-2xl border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">실전 해석 가이드</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-slate-700">
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <p className="font-medium">1. 현재 업황</p>
                    <p className="mt-2">CAPEX, 메모리, 패키징 점수가 높으면 AI 인프라 주도 구간으로 본다.</p>
                  </div>
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <p className="font-medium">2. 다음 국면</p>
                    <p className="mt-2">ASIC/IP, 전력, 기판/테스트 점수가 올라오면 추론·온디바이스 확산을 의심한다.</p>
                  </div>
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <p className="font-medium">3. 리스크 관리</p>
                    <p className="mt-2">CAPEX와 패키징, 메모리 점수가 동시에 꺾이면 본격 경계 신호다.</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="stage" className="space-y-6">
            <Card className="rounded-2xl border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">밸류체인 국면 지도</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  {stageFlow.map((step, idx) => {
                    const strength = stageMap.stageSignalMap[step.key];
                    const active = stageMap.activeStage === step.key;
                    return (
                      <div key={step.key} className={`rounded-2xl border p-4 ${active ? "bg-slate-900 text-white" : "bg-white"}`}>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm text-slate-500 dark:text-slate-300">STEP {idx + 1}</p>
                          <Badge variant={active ? "secondary" : "outline"} className="rounded-xl">{strength}</Badge>
                        </div>
                        <p className="mt-2 font-semibold">{step.label}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                          {step.dependsOn.length === 0 ? (
                            <Badge variant="outline" className="rounded-xl">출발점</Badge>
                          ) : (
                            step.dependsOn.map((dep) => (
                              <Badge key={dep} variant="outline" className="rounded-xl">{dep}</Badge>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">권장 해석 순서</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge className="rounded-xl">CAPEX</Badge>
                  <ArrowRight className="h-4 w-4" />
                  <Badge className="rounded-xl">HBM/패키징</Badge>
                  <ArrowRight className="h-4 w-4" />
                  <Badge className="rounded-xl">ASIC/IP</Badge>
                  <ArrowRight className="h-4 w-4" />
                  <Badge className="rounded-xl">NAND/eSSD</Badge>
                  <ArrowRight className="h-4 w-4" />
                  <Badge className="rounded-xl">기판/테스트</Badge>
                  <ArrowRight className="h-4 w-4" />
                  <Badge className="rounded-xl">온디바이스</Badge>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="signals" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
              <Card className="rounded-2xl border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">시그널 입력</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Input placeholder="제목" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
                  <Input placeholder="출처 (예: 기사, IR, 실적콜)" value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} />
                  <Textarea placeholder="핵심 내용 요약" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} rows={5} />
                  <div className="grid gap-3 md:grid-cols-2">
                    <Select value={draft.chain} onValueChange={(v) => setDraft({ ...draft, chain: v })}>
                      <SelectTrigger className="rounded-xl"><SelectValue placeholder="밸류체인" /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(chainDefinitions).map(([key, item]) => (
                          <SelectItem key={key} value={key}>{item.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={draft.timing} onValueChange={(v) => setDraft({ ...draft, timing: v })}>
                      <SelectTrigger className="rounded-xl"><SelectValue placeholder="시점" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="선행">선행</SelectItem>
                        <SelectItem value="현재">현재</SelectItem>
                        <SelectItem value="후행">후행</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Input placeholder="시그널 유형 (예: 병목, CAPEX 상향, 수율, 출하, 수주)" value={draft.signalType} onChange={(e) => setDraft({ ...draft, signalType: e.target.value })} />
                  <div className="grid gap-3 md:grid-cols-3">
                    <Select value={String(draft.score)} onValueChange={(v) => setDraft({ ...draft, score: Number(v) })}>
                      <SelectTrigger className="rounded-xl"><SelectValue placeholder="방향" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2">강한 긍정</SelectItem>
                        <SelectItem value="1">긍정</SelectItem>
                        <SelectItem value="0">중립</SelectItem>
                        <SelectItem value="-1">부정</SelectItem>
                        <SelectItem value="-2">강한 부정</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input type="number" min="0" max="100" placeholder="신뢰도" value={draft.confidence} onChange={(e) => setDraft({ ...draft, confidence: Number(e.target.value) })} />
                    <Input type="number" min="1" max="5" placeholder="중요도" value={draft.importance} onChange={(e) => setDraft({ ...draft, importance: Number(e.target.value) })} />
                  </div>
                  <Button className="w-full rounded-2xl" onClick={addSignal}>시그널 추가</Button>
                </CardContent>
              </Card>

              <Card className="rounded-2xl border-0 shadow-sm">
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle className="text-lg">시그널 목록</CardTitle>
                    <div className="relative w-full max-w-xs">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input className="pl-9 rounded-xl" placeholder="검색" value={query} onChange={(e) => setQuery(e.target.value)} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 max-h-[700px] overflow-auto">
                  {filteredSignals.map((s) => (
                    <div key={s.id} className="rounded-2xl border p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{s.title}</p>
                          <p className="mt-1 text-sm text-slate-500">{s.source}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge className="rounded-xl">{chainDefinitions[s.chain].label}</Badge>
                          <Badge variant="outline" className="rounded-xl">{s.timing}</Badge>
                          <Badge className={`rounded-xl ${signalBadgeColor(s.score)}`}>{s.score >= 0 ? `+${s.score}` : s.score}</Badge>
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-slate-700 leading-6">{s.text}</p>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        <Badge variant="secondary" className="rounded-xl">유형: {s.signalType}</Badge>
                        <Badge variant="secondary" className="rounded-xl">신뢰도: {s.confidence}</Badge>
                        <Badge variant="secondary" className="rounded-xl">중요도: {s.importance}</Badge>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <Button variant="ghost" size="sm" onClick={() => removeSignal(s.id)}>삭제</Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="framework" className="space-y-6">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="rounded-2xl border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">이 툴이 하는 일</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm leading-6 text-slate-700">
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <p className="font-medium">1. 기사/IR/실적콜 내용을 시그널로 변환</p>
                    <p className="mt-1">예: "메타 CAPEX 상향" → 자본축 선행 긍정 시그널</p>
                  </div>
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <p className="font-medium">2. 밸류체인별 점수 집계</p>
                    <p className="mt-1">CAPEX, 설계, 패키징, 메모리, 전력, 기판 등으로 분류</p>
                  </div>
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <p className="font-medium">3. 현재 업황 + 다음 국면 후보 도출</p>
                    <p className="mt-1">지금 강한 영역과 앞으로 강해질 후보를 분리해서 본다</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">권장 입력 예시</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm leading-6 text-slate-700">
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <p className="font-medium">선행 시그널</p>
                    <p className="mt-1">CAPEX, 자체칩 설계, 전력망 투자, 유리기판 파일럿, AI PC 침투율</p>
                  </div>
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <p className="font-medium">현재 시그널</p>
                    <p className="mt-1">HBM 부족, CoWoS 병목, GPU 리드타임, 수주잔고 증가</p>
                  </div>
                  <div className="rounded-2xl bg-slate-100 p-4">
                    <p className="font-medium">후행 시그널</p>
                    <p className="mt-1">확정 실적, 분기 매출, 영업이익률, 한국 반도체 수출 등</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
