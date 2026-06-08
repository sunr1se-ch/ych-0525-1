import { Router, type Request, type Response } from 'express'
import { getAllBins, updateLastTurnDate } from '../services/analysisService.js'
import type { ApiResponse, CompostBin } from '../types/index.js'

const router = Router()

router.get('/', async (req: Request, res: Response<ApiResponse<CompostBin[]>>) => {
  try {
    const bins = await getAllBins()
    res.json({ success: true, data: bins })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get bins',
    })
  }
})

router.post('/:id/turn', async (req: Request, res: Response<ApiResponse<CompostBin>>) => {
  try {
    const { id } = req.params
    const { turnDate } = req.body

    if (!turnDate) {
      return res.status(400).json({
        success: false,
        error: 'turnDate is required',
      })
    }

    const bin = await updateLastTurnDate(id, turnDate)
    res.json({ success: true, data: bin, message: '翻堆日期已更新' })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update turn date',
    })
  }
})

export default router
