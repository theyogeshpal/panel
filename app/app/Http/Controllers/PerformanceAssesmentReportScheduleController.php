<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PerformanceAssesmentReportScheduleController extends Controller
{

    public function index()
    {
        $data = DB::table('performance_assesment_report_schedule')->get();

        return view('performance-assesment-report-authority.schedule.index', compact('data'));
    }


    public function store(Request $request)
    {
        // Validate the input
        $request->validate([
            'schedule_type' => 'required',
            'start_date' => 'required',
            'end_date' => 'required',
        ]);

        $schedule = DB::table('performance_assesment_report_schedule')
            ->where('schedule_type', $request->schedule_type)
            ->first();
        
        if($schedule){
            return redirect()->back()->with('error', 'Data already exists this schedule type.');
        }

        // Insert into DB
        DB::table('performance_assesment_report_schedule')->insert([
            'schedule_type' => $request->schedule_type,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->route('performance.assesment.report.authority.schedule.index')->with('success', 'Data added successfully.');
    }

    public function edit($id)
    {

        $data = DB::table('performance_assesment_report_schedule')->where('id', $id)->first();

        return view('performance-assesment-report-authority.schedule.edit', compact('data'));
    }

    public function update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'schedule_type' => 'required',
            'start_date' => 'required',
            'end_date' => 'required',
        ]);

        $schedule = DB::table('performance_assesment_report_schedule')
            ->where('schedule_type', $request->schedule_type)
            ->where('id','!=', $id)
            ->first();
        
        if($schedule){
            return redirect()->back()->with('error', 'Data already exists this schedule type.');
        }

        // Prepare update data
        $updateData = [
            'schedule_type' => $request->schedule_type,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date,
            'updated_at' => now(),
        ];


        // Update the record
        DB::table('performance_assesment_report_schedule')->where('id', $id)->update($updateData);

        return redirect()->route('performance.assesment.report.authority.schedule.index')->with('success', 'Data updated successfully.');
    }

    public function destroy($id)
    {
        
        // Delete from database
        DB::table('performance_assesment_report_schedule')->where('id', $id)->delete();

        return redirect()->route('performance.assesment.report.authority.schedule.index')->with('success', 'Data deleted successfully.');

    }


}
