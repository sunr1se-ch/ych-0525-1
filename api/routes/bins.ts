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

function isValidDate(dateStr: string): boolean {
  const regex = /^\d{4}-\d{2}-\d{2}$/
  if (!regex.test(dateStr)) return false
  const date = new Date(dateStr)
  return date instanceof Date && !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateStr
}

function isFutureDate(dateStr: string): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const date = new Date(dateStr)
  return date > today
}

router.post('/:id/turn', async (req: Request, res: Response<ApiResponse<CompostBin>>) => {
  try {
    const { id } = req.params
    const { turnDate } = req.body

    if (!turnDate) {
      return res.status(400).json({
        success: false,
        error: '翻堆日期不能为空',
      })
    }

    if (!isValidDate(turnDate)) {
      return res.status(400).json({
        success: false,
        error: '日期格式错误，请使用 YYYY-MM-DD 格式',
      })
    }

    if (isFutureDate(turnDate)) {
      return res.status(400).json({
        success: false,
        error: '翻堆日期不能是未来日期',
      })
    }

    const bin = await updateLastTurnDate(id, turnDate)
    res.json({ success: true, data: bin, message: '翻堆日期已更新' })
  } catch (error) {
    if (error instanceof Error && error.message === 'Bin not found') {
      return res.status(404).json({
        success: false,
        error: '箱号不存在',
      })
    }
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : '更新翻堆日期失败',
    })
  }
})

export default router
