<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EmployeeExaminationDetailsController extends Controller
{

    public function index()
    {
        $data = DB::table('employee_examination_details')
        ->where('employee_id', auth()->user()->id)
        ->get();

        return view('employee.examination-details.index', compact('data'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'examination_name' => 'required',
            'date_of_passing' => 'required',
            'certificate_no' => 'required',
            'roll_no' => 'required',
            'conducted_by' => 'required',


        ]);
        // Check if a Examination Details with the same name and category already exists
        $exists = DB::table('employee_examination_details')
            ->where('examination_name', $request->examination_name)
            ->where('date_of_passing', $request->date_of_passing)
            ->where('certificate_no', $request->certificate_no)
            ->where('roll_no', $request->roll_no)
            ->where('conducted_by', $request->conducted_by)
            ->where('employee_id', auth()->user()->id)
            ->exists();

        if ($exists) {
            return redirect()->route('examination.details.index')->with('error', 'Examination Details already exists for this category.');
        }



        DB::table('employee_examination_details')->insert([
            'examination_name' => $request->examination_name,
            'date_of_passing' => $request->date_of_passing,
            'certificate_no' => $request->certificate_no,
            'roll_no' => $request->roll_no,
            'conducted_by' => $request->conducted_by,
            'employee_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('examination.details.index')->with('success', 'Examination Details added successfully.');
    }
    public function edit($id)
    {

        $data = DB::table('employee_examination_details')->where('id', $id)->first();

        return view('employee.examination-details.edit', compact('data'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'examination_name' => 'required',
            'date_of_passing' => 'required',
            'certificate_no' => 'required',
            'roll_no' => 'required',
            'conducted_by' => 'required',
        ]);

        // Check if a Examination Details with the same name and category already exists
        $exists = DB::table('employee_examination_details')
            ->where('examination_name', $request->examination_name)
            ->where('date_of_passing', $request->date_of_passing)
            ->where('certificate_no', $request->certificate_no)
            ->where('roll_no', $request->roll_no)
            ->where('conducted_by', $request->conducted_by)
            ->where('employee_id', auth()->user()->id)
            ->where('id', '!=', $id)
            ->exists();

        if ($exists) {
            return redirect()->route('examination.details.index')->with('error', 'Examination Details already exists for this category.');
        }

        // Update the Indent Book record
        DB::table('employee_examination_details')->where('id', $id)->update([
            'examination_name' => $request->examination_name,
            'date_of_passing' => $request->date_of_passing,
            'certificate_no' => $request->certificate_no,
            'roll_no' => $request->roll_no,
            'conducted_by' => $request->conducted_by,
            'employee_id' => auth()->user()->id,
            'updated_at' => now(),
        ]);


        return redirect()->route('examination.details.index')->with('success', 'Examination Details updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('employee_examination_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('examination.details.index')->with('success', 'Examination Details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('examination.details.index')->with('error', 'Failed to delete Examination Details.');
        }
    }


}
