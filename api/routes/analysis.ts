import { Router, type Request, type Response } from 'express'
import { getAnalysis } from '../services/analysisService.js'
import type { ApiResponse, AnalysisResult } from '../types/index.js'

const router = Router()

router.get('/', async (req: Request, res: Response<ApiResponse<AnalysisResult>>) => {
  try {
    const { binNumbers, startDate, endDate } = req.query

    let parsedBinNumbers: string[] | undefined
    if (binNumbers) {
      if (Array.isArray(binNumbers)) {
        parsedBinNumbers = binNumbers as string[]
      } else if (typeof binNumbers === 'string') {
        parsedBinNumbers = binNumbers.split(',').filter(Boolean)
      }
    }

    const result = await getAnalysis(
      parsedBinNumbers,
      startDate as string | undefined,
      endDate as string | undefined
    )

    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get analysis',
    })
  }
})

export default router
