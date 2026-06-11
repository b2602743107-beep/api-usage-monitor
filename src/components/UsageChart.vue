<script setup lang="ts">
import { computed, ref } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent
} from 'echarts/components'
import type { UsageRecord } from '@/types/api'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent, DataZoomComponent])

const props = defineProps<{
  history: UsageRecord[]
  title?: string
}>()

const chartRef = ref()

const option = computed(() => {
  const times = props.history.map((r) => {
    const d = new Date(r.recorded_at)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  })

  const balanceData = props.history.map((r) => r.raw_balance)
  const dailyData = props.history.map((r) => r.daily_usage)
  const costData = props.history.map((r) => r.estimated_cost)

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#151d2e',
      borderColor: 'rgba(56, 189, 248, 0.3)',
      textStyle: { color: '#e2e8f0', fontSize: 12 }
    },
    legend: {
      data: ['余额', '当日消费', '费用估算'],
      textStyle: { color: '#94a3b8' },
      top: 0
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '12%',
      top: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: times,
      axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.3)' } },
      axisLabel: { color: '#64748b', fontSize: 11 }
    },
    yAxis: [
      {
        type: 'value',
        name: '金额 (¥)',
        nameTextStyle: { color: '#64748b' },
        splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.08)' } },
        axisLabel: { color: '#64748b' }
      },
      {
        type: 'value',
        name: '费用',
        nameTextStyle: { color: '#64748b' },
        splitLine: { show: false },
        axisLabel: { color: '#64748b', formatter: '¥{value}' }
      }
    ],
    dataZoom: [
      {
        type: 'inside',
        start: Math.max(0, 100 - (60 / Math.max(props.history.length, 1)) * 100)
      }
    ],
    series: [
      {
        name: '余额',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        data: balanceData,
        lineStyle: { color: '#34d399', width: 2 },
        itemStyle: { color: '#34d399' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(52, 211, 153, 0.25)' },
              { offset: 1, color: 'rgba(52, 211, 153, 0)' }
            ]
          }
        }
      },
      {
        name: '当日消费',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        data: dailyData,
        lineStyle: { color: '#38bdf8', width: 2 },
        itemStyle: { color: '#38bdf8' }
      },
      {
        name: '费用估算',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        symbol: 'circle',
        symbolSize: 4,
        data: costData,
        lineStyle: { color: '#c084fc', width: 2 },
        itemStyle: { color: '#c084fc' }
      }
    ]
  }
})
</script>

<template>
  <div class="chart-container card">
    <div class="chart-header">
      <h3>{{ title || '余额与消费趋势' }}</h3>
      <span class="chart-hint">每 30 秒自动更新</span>
    </div>
    <VChart
      ref="chartRef"
      class="chart"
      :option="option"
      autoresize
    />
    <div v-if="!history.length" class="chart-empty">
      暂无数据，请添加 API 并等待首次轮询
    </div>
  </div>
</template>

<style scoped>
.chart-container {
  position: relative;
  min-height: 360px;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.chart-header h3 {
  font-size: 16px;
  font-weight: 600;
}

.chart-hint {
  font-size: 12px;
  color: var(--text-muted);
}

.chart {
  width: 100%;
  height: 320px;
}

.chart-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: 14px;
  pointer-events: none;
  padding-top: 40px;
}
</style>
