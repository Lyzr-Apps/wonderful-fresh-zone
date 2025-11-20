'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AlertCircle, Download, Plus, History, Zap, CheckCircle2, AlertTriangle } from 'lucide-react'

interface AdvisoryResponse {
  executive_summary: string
  key_findings: string[]
  strategic_recommendations: Array<{
    title: string
    rationale: string
    implementation_approach: string
  }>
  data_sources_referenced: string[]
  confidence: string
}

interface ReportContent {
  report_metadata: {
    title: string
    date: string
    document_type: string
  }
  report_content: {
    header: string
    executive_summary: string
    strategic_context: string
    key_findings: Array<{
      finding: string
      implication: string
    }>
    strategic_recommendations: Array<{
      title: string
      rationale: string
      priority: string
      implementation_approach: string
    }>
  }
  status: string
  confidence: string
}

interface HistoryItem {
  id: string
  query: string
  timestamp: string
  advisory: AdvisoryResponse
  report: ReportContent
  status: 'completed' | 'processing' | 'error'
}

interface APIResponse {
  success: boolean
  response: {
    workflow_status: string
    corporate_query: string
    advisory_response: AdvisoryResponse
    formatted_report: {
      report_metadata: ReportContent['report_metadata']
      report_content: ReportContent['report_content']
    }
    workflow_metadata: {
      timestamp: string
      duration: number
      agents_used: string[]
    }
  }
  raw_response: string
  agent_id: string
  user_id: string
  session_id: string
  timestamp: string
  error?: string
}

export default function GartnerAdvisoryApp() {
  const [currentView, setCurrentView] = useState<'query' | 'results' | 'history'>('query')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [currentResult, setCurrentResult] = useState<APIResponse | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<HistoryItem | null>(null)
  const [showHistoryDetail, setShowHistoryDetail] = useState(false)

  const ADVISORY_AGENT_ID = '68fd263d71c6b27d6c8eb80f'
  const MANAGER_AGENT_ID = '68fd263d71c6b27d6c8eb80f'

  async function handleGetAdvisory(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim()) {
      setError('Please enter a strategic question or business challenge.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `As the Advisory Intelligence Manager, coordinate a comprehensive advisory workflow for this corporate strategic query: "${query}".

First, route to Research Advisory Agent to search Gartner analyst reports knowledge base and generate strategic recommendations with: executive_summary (2-3 sentences), key_findings (array of 5 findings), strategic_recommendations (array of 3 with title/rationale/implementation_approach), data_sources_referenced, and confidence level.

Then route to Report Generation Agent to transform the advisory into a professional leadership report with: report_metadata (title/date/document_type), report_content (header/executive_summary/strategic_context/key_findings with implication/strategic_recommendations with priority levels).

Return the complete workflow response with workflow_status, corporate_query, advisory_response, formatted_report, and workflow_metadata.

Ensure all responses are valid JSON with proper structure.`,
          agent_id: MANAGER_AGENT_ID,
          session_id: `session-${Date.now()}`,
          user_id: `user-${Date.now()}`,
        }),
      })

      const data = (await res.json()) as APIResponse

      if (data.success && data.response) {
        const parsed = typeof data.response === 'string' ? JSON.parse(data.response) : data.response

        const historyEntry: HistoryItem = {
          id: `advisory-${Date.now()}`,
          query,
          timestamp: new Date().toISOString(),
          advisory: parsed.advisory_response || {},
          report: parsed.formatted_report || {},
          status: 'completed',
        }

        setHistory((prev) => [historyEntry, ...prev])
        setCurrentResult(data)
        setCurrentView('results')
        setQuery('')
      } else {
        setError(data.error || 'Failed to generate advisory. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleNewQuery() {
    setCurrentView('query')
    setQuery('')
    setError('')
  }

  function downloadReport() {
    if (!currentResult?.response?.formatted_report) return

    const report = currentResult.response.formatted_report.report_content
    const metadata = currentResult.response.formatted_report.report_metadata

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>${metadata.title}</title>
<style>
body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a1a1a; line-height: 1.6; }
.header { border-bottom: 3px solid #003D79; padding-bottom: 20px; margin-bottom: 40px; }
.gartner-brand { color: #003D79; font-size: 28px; font-weight: bold; margin-bottom: 5px; }
.doc-type { color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
.section-title { color: #003D79; font-size: 20px; font-weight: bold; margin-top: 30px; margin-bottom: 15px; border-left: 4px solid #F0AB00; padding-left: 15px; }
.finding { margin-bottom: 15px; padding: 12px; background: #f5f5f5; border-radius: 4px; }
.finding-text { font-weight: 600; margin-bottom: 5px; }
.implication { color: #555; font-size: 14px; }
.recommendation { margin-bottom: 20px; padding: 12px; background: #f9f9f9; border-left: 4px solid #F0AB00; }
.rec-title { font-weight: bold; color: #003D79; margin-bottom: 8px; }
.priority { display: inline-block; padding: 2px 8px; font-size: 11px; font-weight: bold; border-radius: 3px; background: #E8E8E8; margin-left: 10px; }
.priority.high { background: #FFE8E8; color: #8B0000; }
.rec-text { color: #555; font-size: 14px; line-height: 1.5; }
.footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ccc; color: #999; font-size: 12px; }
</style>
</head>
<body>
<div class="header">
  <div class="gartner-brand">GARTNER</div>
  <div style="color: #003D79; font-size: 18px; font-weight: 500;">${metadata.title}</div>
  <div class="doc-type">${metadata.document_type} | ${metadata.date}</div>
</div>

<div class="section-title">Executive Summary</div>
<p>${report.executive_summary}</p>

<div class="section-title">Strategic Context</div>
<p>${report.strategic_context}</p>

<div class="section-title">Key Findings</div>
${report.key_findings
  .map(
    (f) => `
<div class="finding">
  <div class="finding-text">${f.finding}</div>
  <div class="implication">Implication: ${f.implication}</div>
</div>
`
  )
  .join('')}

<div class="section-title">Strategic Recommendations</div>
${report.strategic_recommendations
  .map(
    (r) => `
<div class="recommendation">
  <div class="rec-title">
    ${r.title}
    <span class="priority ${r.priority?.toLowerCase()}">${r.priority}</span>
  </div>
  <div class="rec-text"><strong>Rationale:</strong> ${r.rationale}</div>
  <div class="rec-text" style="margin-top: 8px;"><strong>Implementation:</strong> ${r.implementation_approach}</div>
</div>
`
  )
  .join('')}

<div class="footer">
  <p>Generated on ${metadata.date}</p>
  <p>This report contains Gartner analyst insights and strategic recommendations.</p>
</div>
</body>
</html>
    `

    const blob = new Blob([htmlContent], { type: 'text/html' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Gartner-Advisory-${Date.now()}.html`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-900 to-blue-700 rounded flex items-center justify-center">
              <span className="text-white font-bold text-sm">G</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Gartner Advisory Intelligence</h1>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant={currentView === 'query' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCurrentView('query')}
              className={currentView === 'query' ? 'bg-blue-900 text-white' : ''}
            >
              <Plus className="w-4 h-4 mr-2" />
              New Query
            </Button>
            <Button
              variant={currentView === 'history' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCurrentView('history')}
              className={currentView === 'history' ? 'bg-blue-900 text-white' : ''}
            >
              <History className="w-4 h-4 mr-2" />
              History
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Query Interface */}
        {currentView === 'query' && (
          <div className="max-w-2xl mx-auto">
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Strategic Advisory Query</h2>
              <p className="text-slate-600">
                Submit your corporate strategy question to receive data-driven insights from Gartner analyst reports.
              </p>
            </div>

            <Card className="border-0 shadow-lg">
              <CardHeader className="border-b bg-gradient-to-r from-blue-50 to-slate-50 pb-6">
                <CardTitle className="text-blue-900 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-500" />
                  Enter Your Question
                </CardTitle>
                <CardDescription>
                  Ask about digital transformation, market trends, technology strategy, or business challenges.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleGetAdvisory} className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-slate-700">Strategic Question</label>
                    <Textarea
                      placeholder="Example: How should we approach digital transformation in financial services given current market dynamics and emerging technologies?"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="min-h-[200px] resize-none text-base border-slate-200 focus:border-blue-900 focus:ring-blue-900"
                    />
                    <div className="flex justify-between items-center">
                      <p className="text-xs text-slate-500">Provide detailed context for comprehensive insights</p>
                      <span className="text-xs font-medium text-slate-600">{query.length} characters</span>
                    </div>
                  </div>

                  {error && (
                    <div className="flex gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-red-900">Error</p>
                        <p className="text-sm text-red-700 mt-1">{error}</p>
                      </div>
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={loading || !query.trim()}
                    className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold py-3 text-base"
                  >
                    {loading ? (
                      <>
                        <div className="w-4 h-4 mr-2 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Generating Advisory...
                      </>
                    ) : (
                      <>
                        <Zap className="w-5 h-5 mr-2" />
                        Get Advisory
                      </>
                    )}
                  </Button>
                </form>

                <Separator className="mt-8" />

                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                    <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      Sample Queries
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-700">
                      <li>• AI adoption strategy for enterprise</li>
                      <li>• Cloud migration best practices</li>
                      <li>• Cybersecurity framework updates</li>
                    </ul>
                  </div>
                  <div className="p-4 bg-amber-50 rounded-lg border border-amber-100">
                    <h4 className="font-semibold text-amber-900 mb-2 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      Pro Tips
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-700">
                      <li>• Include industry context</li>
                      <li>• Mention specific challenges</li>
                      <li>• Define success metrics</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Results Screen */}
        {currentView === 'results' && currentResult && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-2">Advisory Results</h2>
                <p className="text-slate-600 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  Advisory generated successfully
                </p>
              </div>
              <Button
                onClick={handleNewQuery}
                variant="outline"
                className="border-blue-900 text-blue-900 hover:bg-blue-50"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Query
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Advisory Response */}
              <div className="lg:col-span-2">
                <Card className="border-0 shadow-lg h-full">
                  <CardHeader className="border-b bg-gradient-to-r from-blue-50 to-slate-50">
                    <CardTitle className="text-blue-900">Strategic Advisory</CardTitle>
                    <CardDescription>Detailed findings and recommendations from Gartner research</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <ScrollArea className="h-[600px] pr-4">
                      <div className="space-y-8">
                        {/* Executive Summary */}
                        <div>
                          <h3 className="font-bold text-lg text-slate-900 mb-3">Executive Summary</h3>
                          <p className="text-slate-700 leading-relaxed bg-blue-50 p-4 rounded-lg border border-blue-100">
                            {currentResult.response?.advisory_response?.executive_summary ||
                              'Executive summary not available'}
                          </p>
                        </div>

                        {/* Key Findings */}
                        <div>
                          <h3 className="font-bold text-lg text-slate-900 mb-3">Key Findings</h3>
                          <div className="space-y-3">
                            {currentResult.response?.advisory_response?.key_findings?.map((finding, idx) => (
                              <div key={idx} className="flex gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                                <Badge className="bg-blue-900 text-white flex-shrink-0 h-fit">
                                  {idx + 1}
                                </Badge>
                                <p className="text-slate-700 leading-relaxed flex-1">{finding}</p>
                              </div>
                            )) || <p className="text-slate-500">No findings available</p>}
                          </div>
                        </div>

                        {/* Strategic Recommendations */}
                        <div>
                          <h3 className="font-bold text-lg text-slate-900 mb-3">Strategic Recommendations</h3>
                          <div className="space-y-4">
                            {currentResult.response?.advisory_response?.strategic_recommendations?.map(
                              (rec, idx) => (
                                <Card key={idx} className="border-l-4 border-l-amber-500 bg-white">
                                  <CardContent className="pt-4">
                                    <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                                      <span className="text-amber-600 font-bold">{idx + 1}.</span>
                                      {rec.title}
                                    </h4>
                                    <div className="space-y-2 text-sm">
                                      <div>
                                        <p className="font-semibold text-slate-700 mb-1">Rationale</p>
                                        <p className="text-slate-600">{rec.rationale}</p>
                                      </div>
                                      <div>
                                        <p className="font-semibold text-slate-700 mb-1">Implementation Approach</p>
                                        <p className="text-slate-600">{rec.implementation_approach}</p>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              )
                            ) || <p className="text-slate-500">No recommendations available</p>}
                          </div>
                        </div>

                        {/* Data Sources */}
                        {currentResult.response?.advisory_response?.data_sources_referenced?.length > 0 && (
                          <div>
                            <h3 className="font-bold text-lg text-slate-900 mb-3">Data Sources Referenced</h3>
                            <div className="flex flex-wrap gap-2">
                              {currentResult.response.advisory_response.data_sources_referenced.map((source, idx) => (
                                <Badge key={idx} variant="secondary" className="bg-slate-200 text-slate-800">
                                  {source}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Confidence */}
                        {currentResult.response?.advisory_response?.confidence && (
                          <div className="flex items-center gap-2 p-4 bg-green-50 rounded-lg border border-green-100">
                            <CheckCircle2 className="w-5 h-5 text-green-600" />
                            <span className="text-sm font-medium text-green-900">
                              Confidence Level: {currentResult.response.advisory_response.confidence}
                            </span>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>

              {/* Report Preview */}
              <div className="lg:col-span-1">
                <Card className="border-0 shadow-lg h-full flex flex-col">
                  <CardHeader className="border-b bg-gradient-to-r from-amber-50 to-slate-50">
                    <CardTitle className="text-amber-900">Leadership Report</CardTitle>
                    <CardDescription>Professional report ready for distribution</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6 flex-1 flex flex-col">
                    <ScrollArea className="flex-1 mb-4">
                      <div className="space-y-4 pr-4">
                        {/* Report Preview */}
                        <div className="border-2 border-slate-200 rounded-lg p-4 bg-white space-y-3">
                          <div className="border-b border-slate-200 pb-3">
                            <p className="text-xs uppercase tracking-widest text-slate-500 font-bold">GARTNER</p>
                            <h4 className="font-bold text-slate-900 text-sm mt-2">
                              {currentResult.response?.formatted_report?.report_metadata?.title ||
                                'Advisory Report'}
                            </h4>
                            <p className="text-xs text-slate-500 mt-1">
                              {currentResult.response?.formatted_report?.report_metadata?.document_type} |{' '}
                              {currentResult.response?.formatted_report?.report_metadata?.date}
                            </p>
                          </div>

                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-slate-700 uppercase">Executive Summary</p>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {currentResult.response?.formatted_report?.report_content?.executive_summary ||
                                'Summary not available'}
                            </p>
                          </div>

                          {currentResult.response?.formatted_report?.report_content?.key_findings?.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-xs font-semibold text-slate-700 uppercase">Key Findings</p>
                              <ul className="text-xs text-slate-600 space-y-1">
                                {currentResult.response.formatted_report.report_content.key_findings
                                  .slice(0, 3)
                                  .map((f, idx) => (
                                    <li key={idx}>• {f.finding}</li>
                                  ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        <Badge className="bg-blue-900 text-white w-fit">Report Preview</Badge>
                      </div>
                    </ScrollArea>

                    <div className="space-y-3 pt-4 border-t">
                      <Button
                        onClick={downloadReport}
                        className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download PDF Report
                      </Button>
                      <Button variant="outline" className="w-full" onClick={handleNewQuery}>
                        New Query
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}

        {/* History View */}
        {currentView === 'history' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Reports History</h2>
              <p className="text-slate-600">Access and review your previously generated advisories</p>
            </div>

            {history.length === 0 ? (
              <Card className="border-0 shadow-lg">
                <CardContent className="pt-12 pb-12">
                  <div className="text-center">
                    <History className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">No History Yet</h3>
                    <p className="text-slate-600 mb-6">
                      Your advisory queries and generated reports will appear here.
                    </p>
                    <Button
                      onClick={() => setCurrentView('query')}
                      className="bg-blue-900 hover:bg-blue-800 text-white"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create Your First Advisory
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {history.map((item) => (
                  <Card
                    key={item.id}
                    className="border-0 shadow cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => {
                      setSelectedHistoryItem(item)
                      setShowHistoryDetail(true)
                    }}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm text-slate-500">
                            {new Date(item.timestamp).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                          <h3 className="font-semibold text-slate-900 mt-1 line-clamp-2">{item.query}</h3>
                          <Badge className="bg-green-100 text-green-800 mt-2">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Completed
                          </Badge>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-400" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* History Detail Dialog */}
      <Dialog open={showHistoryDetail} onOpenChange={setShowHistoryDetail}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Advisory Details</DialogTitle>
            <DialogDescription>
              {selectedHistoryItem && (
                <span>
                  {new Date(selectedHistoryItem.timestamp).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          {selectedHistoryItem && (
            <Tabs defaultValue="query" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="query">Query</TabsTrigger>
                <TabsTrigger value="advisory">Advisory</TabsTrigger>
                <TabsTrigger value="report">Report</TabsTrigger>
              </TabsList>

              <TabsContent value="query" className="space-y-4">
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <h4 className="font-semibold text-blue-900 mb-2">Original Query</h4>
                  <p className="text-slate-700">{selectedHistoryItem.query}</p>
                </div>
              </TabsContent>

              <TabsContent value="advisory" className="space-y-4">
                {selectedHistoryItem.advisory.executive_summary && (
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-2">Executive Summary</h4>
                    <p className="text-slate-700 bg-blue-50 p-4 rounded-lg border border-blue-100">
                      {selectedHistoryItem.advisory.executive_summary}
                    </p>
                  </div>
                )}

                {selectedHistoryItem.advisory.key_findings && selectedHistoryItem.advisory.key_findings.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-2">Key Findings</h4>
                    <div className="space-y-2">
                      {selectedHistoryItem.advisory.key_findings.map((finding, idx) => (
                        <div key={idx} className="flex gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                          <Badge className="bg-blue-900 text-white flex-shrink-0 h-fit">{idx + 1}</Badge>
                          <p className="text-slate-700 text-sm">{finding}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="report" className="space-y-4">
                {selectedHistoryItem.report.report_metadata && (
                  <div className="p-4 bg-amber-50 rounded-lg border border-amber-100">
                    <h4 className="font-semibold text-amber-900 mb-2">Report Information</h4>
                    <div className="space-y-1 text-sm text-slate-700">
                      <p>
                        <strong>Title:</strong> {selectedHistoryItem.report.report_metadata.title}
                      </p>
                      <p>
                        <strong>Date:</strong> {selectedHistoryItem.report.report_metadata.date}
                      </p>
                      <p>
                        <strong>Type:</strong> {selectedHistoryItem.report.report_metadata.document_type}
                      </p>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ChevronRight(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="9 18 15 12 9 6"></polyline>
    </svg>
  )
}
