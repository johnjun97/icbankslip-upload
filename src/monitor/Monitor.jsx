import { useEffect, useState } from 'react'
import useMonitorAuth from './hooks/useMonitorAuth'
import { supabase } from '../lib/supabase'
import './Monitor.css'
import { debugError } from '../lib/debug'
import useMonitorStats from './hooks/useMonitorStats'
import useMonitorData from './hooks/useMonitorData'
import useMonitorChart from './hooks/useMonitorChart'
import MonitorHeader from './components/MonitorHeader'
import SummaryCards from './components/SummaryCards'
import UploadPrintCard from './components/UploadPrintCard'
import packageInfo from '../../package.json'

function Monitor() {

    const {
        user,
        checkingUser
    } = useMonitorAuth()

    // console.log("[Monitor] user:", user)
    // console.log("[Monitor] checkingUser:", checkingUser)


    // default time filter
    const [chartRange, setChartRange] = useState("today")
    const [printSources, setPrintSources] = useState([])
    const [printSource, setPrintSource] = useState("all")
    const [refreshTrigger, setRefreshTrigger] = useState(0)

    useEffect(() => {

        const interval = setInterval(() => {

            console.log(
                `[Monitor] Refreshing all data at ${new Date().toLocaleTimeString()}`
            )

            setRefreshTrigger(prev => prev + 1)

        }, 60000)

        return () => {
            clearInterval(interval)
        }

    }, [])

    const {
        total,
        totalUploadFiles,
        loadingUploadFiles,
        printed,
        printJob,
        loadingTotal,
        loadingPrinted,
        loadingPrintJob
    } = useMonitorStats(
        user,
        chartRange,
        printSource,
        refreshTrigger
    )

    const {
        pending,
        expired,
        storageFiles,
        totalSubmission,
        totalLog,
        loadingData,
        lastUpdated
    } = useMonitorData(
        user,
        refreshTrigger
    )

    const {
        chartData
    } = useMonitorChart(
        user,
        chartRange,
        printSource,
        refreshTrigger
    )

    const loadPrintSources = async () => {

        let allData = []
        let from = 0
        const batchSize = 1000

        while (true) {

            const { data, error } = await supabase
                .from('submissions')
                .select('printed_from')
                .not('printed_from', 'is', null)
                .range(from, from + batchSize - 1)

            if (error) {
                debugError("Load print sources error:", error)
                return
            }

            allData = [...allData, ...data]

            if (data.length < batchSize) break

            from += batchSize
        }

        const uniqueSources = [
            ...new Set(allData.map(item => item.printed_from))
        ]

        console.log("Total records:", allData.length)
        console.log("Unique sources:", uniqueSources)

        setPrintSources(uniqueSources)

    }

    useEffect(() => {

        if (user) {
            loadPrintSources()
        }

    }, [user])

    if (checkingUser) {
        return (
            <div className="monitor-loading">
                Checking login...
            </div>
        )
    }

    const logout = async () => {

        await supabase.auth.signOut()

        window.location.href = "/monitor-login"

    }

    return (
        <div className="monitor-page">

            <MonitorHeader
                email={user.email}
                lastUpdated={lastUpdated}
                onLogout={logout}
                version={packageInfo.version}
            />

            <SummaryCards
                loading={loadingData}
                storageFiles={storageFiles}
                pending={pending}
                expired={expired}
                totalSubmission={totalSubmission}
                totalLog={totalLog}
            />

            <UploadPrintCard
                printJob={printJob}
                loadingPrintJob={loadingPrintJob}
                total={total}
                totalUploadFiles={totalUploadFiles}
                printed={printed}
                loadingTotal={loadingTotal}
                loadingUploadFiles={loadingUploadFiles}
                loadingPrinted={loadingPrinted}
                printSource={printSource}
                setPrintSource={setPrintSource}
                printSources={printSources}
                chartData={chartData}
                chartRange={chartRange}
                setChartRange={setChartRange}
            />

        </div>
    )
}

export default Monitor