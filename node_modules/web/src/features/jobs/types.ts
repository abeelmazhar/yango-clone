export type JobType = 'ride' | 'delivery'
export type JobStatus = 'requested' | 'accepted' | 'enroute' | 'completed' | 'cancelled'

export type Job = {
  id: number
  type: JobType
  user_id: number
  driver_id: number | null
  pickup_label: string
  pickup_lat: number
  pickup_lng: number
  dropoff_label: string
  dropoff_lat: number
  dropoff_lng: number
  distance_km: number
  fare: number
  status: JobStatus
  created_at: string
  updated_at: string
  driver_name?: string | null
  driver_vehicle?: string | null
  driver_plate?: string | null
}


