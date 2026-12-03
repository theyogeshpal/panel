<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SARExamDutyAssignedController extends Controller
{

    public function index()
    {
        $data = DB::table('sar_exam_duties')->get();

        return view('organization.SAR-exam-duty-assigned.index', compact('data'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'level' => 'required',
            'duty_name' => 'required',

        ]);
        // Check if a SAR Exam Duties with the same name and category already exists
        $exists = DB::table('sar_exam_duties')
            ->where('level', $request->level)
            ->where('duty_name', $request->duty_name)
            ->exists();

        if ($exists) {
            return redirect()->route('sar.exam.duties.assigned.index')->with('error', 'SAR Exam Duties already exists for this category.');
        }



        DB::table('sar_exam_duties')->insert([
            'level' => $request->level ?: null,
            'duty_name' => $request->duty_name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('sar.exam.duties.assigned.index')->with('success', 'SAR Exam Duties added successfully.');
    }
    public function edit($id)
    {

        $data = DB::table('sar_exam_duties')->where('id', $id)->first();
        return view('organization.SAR-exam-duty-assigned.edit', compact('data'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'level' => 'required',
            'duty_name' => 'required',
        ]);

        // Check if a SAR Exam Duties with the same name and category already exists
        $exists = DB::table('sar_exam_duties')
            ->where('level', $request->level)
            ->where('duty_name', $request->duty_name)
            ->where('id', '!=', $id)
            ->exists();

        if ($exists) {
            return redirect()->route('sar.exam.duties.assigned.index')->with('error', 'SAR Exam Duties already exists for this category.');
        }

        // Update the Indent Book record
        DB::table('sar_exam_duties')->where('id', $id)->update([
            'level' => $request->level ?: null,
            'duty_name' => $request->duty_name,
            'updated_at' => now(),
        ]);


        return redirect()->route('sar.exam.duties.assigned.index')->with('success', 'SAR Exam Duties updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('sar_exam_duties')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('sar.exam.duties.assigned.index')->with('success', 'SAR Exam Duties deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('sar.exam.duties.assigned.index')->with('error', 'Failed to delete SAR Exam Duties.');
        }
    }


}
