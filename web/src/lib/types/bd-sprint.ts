export interface BdSprint {
  id: string
  weekLabel: string
  weekStart: string
  status: 'active' | 'completed'
  createdAt: string
  completedAt: string | null
}

export interface BdSprintItem {
  id: string
  sprintId: string
  projectId: string
  rank: number
  bdAsk: string
  addedAt: string
}

export interface BdSprintItemWithProject extends BdSprintItem {
  projectName: string
  client: string
  location: string
  stage: string
}
