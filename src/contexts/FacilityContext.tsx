import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Facility } from '../lib/types'
import { useAuth } from './AuthContext'

interface FacilityContextType {
  facilities: Facility[]
  activeFacility: Facility | null
  setActiveFacility: (f: Facility) => void
  loading: boolean
  refetch: () => void
}

const FacilityContext = createContext<FacilityContextType | null>(null)

export function FacilityProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [activeFacility, setActiveFacility] = useState<Facility | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) fetchFacilities()
    else { setFacilities([]); setActiveFacility(null); setLoading(false) }
  }, [user])

  async function fetchFacilities() {
    setLoading(true)
    const { data, error } = await supabase
      .from('facilities')
      .select('*')
      .order('name')

    if (!error && data) {
      setFacilities(data as Facility[])
      if (data.length > 0 && !activeFacility) {
        setActiveFacility(data[0] as Facility)
      }
    }
    setLoading(false)
  }

  return (
    <FacilityContext.Provider value={{
      facilities,
      activeFacility,
      setActiveFacility,
      loading,
      refetch: fetchFacilities
    }}>
      {children}
    </FacilityContext.Provider>
  )
}

export function useFacility() {
  const ctx = useContext(FacilityContext)
  if (!ctx) throw new Error('useFacility must be used within FacilityProvider')
  return ctx
}
