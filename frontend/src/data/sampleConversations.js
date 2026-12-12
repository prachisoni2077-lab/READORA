function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

export function createSampleConversations() {
  const marketPdf = {
    id: 'demo-pdf-market-outlook',
    fileName: 'Q3_Market_Outlook.pdf',
    fileSize: 2_400_000,
    mimeType: 'application/pdf',
    pageCount: null,
    source: 'sample',
    selectedAt: hoursAgo(4),
  }
  const leasePdf = {
    id: 'demo-pdf-lease',
    fileName: 'Apartment_Lease_2025.pdf',
    fileSize: 1_180_000,
    mimeType: 'application/pdf',
    pageCount: null,
    source: 'sample',
    selectedAt: hoursAgo(20),
  }
  const researchPdf = {
    id: 'demo-pdf-research',
    fileName: 'Project_Atlas_Research.pdf',
    fileSize: 3_720_000,
    mimeType: 'application/pdf',
    pageCount: null,
    source: 'sample',
    selectedAt: hoursAgo(48),
  }

  return [
    {
      id: 'sample-chat-market-outlook',
      title: 'Q3 market outlook',
      pdf: marketPdf,
      createdAt: hoursAgo(4),
      lastActivityAt: hoursAgo(3.89),
      messages: [
        {
          id: 'sample-market-question',
          role: 'user',
          content: 'What are the report’s main takeaways?',
          createdAt: hoursAgo(3.9),
        },
        {
          id: 'sample-market-answer',
          role: 'assistant',
          content:
            'This is a sample answer for the dashboard preview. The report highlights cautious growth expectations, continued investment in automation, and the importance of monitoring regional demand.',
          createdAt: hoursAgo(3.89),
          isDemo: true,
          sources: [{ label: 'Executive summary', page: 3 }],
        },
      ],
    },
    {
      id: 'sample-chat-lease',
      title: 'Lease renewal clauses',
      pdf: leasePdf,
      createdAt: hoursAgo(20),
      lastActivityAt: hoursAgo(19.79),
      messages: [
        {
          id: 'sample-lease-question',
          role: 'user',
          content: 'When should I give notice before renewing?',
          createdAt: hoursAgo(19.8),
        },
        {
          id: 'sample-lease-answer',
          role: 'assistant',
          content:
            'This is a sample answer for the dashboard preview. The example lease asks for written notice at least 60 days before the current term ends.',
          createdAt: hoursAgo(19.79),
          isDemo: true,
          sources: [{ label: 'Renewal terms', page: 8 }],
        },
      ],
    },
    {
      id: 'sample-chat-atlas',
      title: 'Project Atlas research',
      pdf: researchPdf,
      createdAt: hoursAgo(48),
      lastActivityAt: hoursAgo(47.79),
      messages: [
        {
          id: 'sample-atlas-question',
          role: 'user',
          content: 'Summarize the goals in this research brief.',
          createdAt: hoursAgo(47.8),
        },
        {
          id: 'sample-atlas-answer',
          role: 'assistant',
          content:
            'This is a sample answer for the dashboard preview. The brief focuses on evaluating feasibility, identifying key risks, and outlining milestones for a pilot.',
          createdAt: hoursAgo(47.79),
          isDemo: true,
          sources: [{ label: 'Project objectives', page: 2 }],
        },
      ],
    },
  ]
}
