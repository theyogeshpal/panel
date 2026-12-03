<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TraningDetailsController extends Controller
{

    public function index()
    {
        $traning_details = DB::table('traning_details')
            ->leftjoin('employees', 'traning_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')

            ->leftjoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
            ->leftjoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
            ->leftjoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
            ->leftjoin('platforms', 'traning_details.platform', '=', 'platforms.id')
            ->select(
                'traning_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'type_of_tranings.name as type_of_traning',
                'mode_of_tranings.name as mode_of_traning',
                'organizing_institute_agency.name as organizing_institution_agency',
                'platforms.name as platform',
            )
            ->where('traning_details.user_id', auth()->user()->id)
            // ->where('traning_details.status', 2)
            ->orderBy('traning_details.id', 'DESC')
            ->get();

        $type_of_tranings = DB::table('type_of_tranings')->get();
        $mode_of_tranings = DB::table('mode_of_tranings')->get();
        $organizing_institution_agency = DB::table('organizing_institute_agency')->get();
        $platforms = DB::table('platforms')->get();

        return view('traning-details.index', compact('traning_details', 'type_of_tranings', 'mode_of_tranings', 'organizing_institution_agency','platforms'));
    }


    public function store(Request $request)
    {
        // Validate the input
        $request->validate([
            'traning_category' => 'required',
            'name_of_the_traning_program' => 'required',
            'type_of_traning' => 'required',
            'mode_of_traning' => 'required',
            'organizing_institution_agency' => 'required',
            'venue' => 'nullable',
            'platform' => 'nullable',
            'start_date' => 'required',
            'end_date' => 'required',
            'duration' => 'required',
            'purpose_objective_of_attending_the_traning' => 'required',
            'file' => 'required',
            'status' => 'required',
        ]);

        // Handle file upload
        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/traning_files'), $filename);
        } else {
            return back()->with('error', 'File upload failed.');
        }

        // Insert into DB
        DB::table('traning_details')->insert([
            'traning_category' => $request->traning_category,
            'name_of_the_traning_program' => $request->name_of_the_traning_program,
            'type_of_traning' => $request->type_of_traning,
            'mode_of_traning' => $request->mode_of_traning,
            'organizing_institution_agency' => $request->organizing_institution_agency,
            'venue' => $request->venue,
            'platform' => $request->platform,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date,
            'duration' => $request->duration,
            'duration_type' =>$request->duration_type,
            'purpose_objective_of_attending_the_traning' => $request->purpose_objective_of_attending_the_traning,
            'file' => $filename,
            'status' => $request->status,
            'user_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return redirect()->route('traning.details.index')->with('success', 'Traning Details added successfully.');
    }

    public function edit($id)
    {

        $traning_detail = DB::table('traning_details')->where('id', $id)->first();

        $type_of_tranings = DB::table('type_of_tranings')->get();
        $mode_of_tranings = DB::table('mode_of_tranings')->get();
        $organizing_institution_agency = DB::table('organizing_institute_agency')->get();
        $platforms = DB::table('platforms')->get();

        return view('traning-details.edit', compact('traning_detail', 'type_of_tranings', 'mode_of_tranings', 'organizing_institution_agency','platforms'));
    }

    public function update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'traning_category' => 'required',
            'name_of_the_traning_program' => 'required',
            'type_of_traning' => 'required',
            'mode_of_traning' => 'required',
            'organizing_institution_agency' => 'required',
            'venue' => 'nullable',
            'platform' => 'nullable',
            'start_date' => 'required',
            'end_date' => 'required',
            'duration' => 'required',
            'purpose_objective_of_attending_the_traning' => 'required',
            'file' => 'nullable', // optional
            'status' => 'required',
        ]);

        // Prepare update data
        $updateData = [
            'traning_category' => $request->traning_category,
            'name_of_the_traning_program' => $request->name_of_the_traning_program,
            'type_of_traning' => $request->type_of_traning,
            'mode_of_traning' => $request->mode_of_traning,
            'organizing_institution_agency' => $request->organizing_institution_agency,
            'venue' => $request->mode_of_traning == 2 ? $request->venue : null,
            'platform' => $request->mode_of_traning == 1 ? $request->platform : null,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date,
            'duration' => $request->duration,
            'duration_type' =>$request->duration_type,
            'purpose_objective_of_attending_the_traning' => $request->purpose_objective_of_attending_the_traning,
            'status' => $request->status,
            'user_id' => auth()->user()->id,
            'updated_at' => now(),
        ];

        // Handle file upload if exists
        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/traning_files'), $filename);

            // Add file name to update data
            $updateData['file'] = $filename;
        }

        // Update the record
        DB::table('traning_details')->where('id', $id)->update($updateData);

        return redirect()->route('traning.details.index')->with('success', 'Traning Details updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            // Pehle record fetch karo
            $traning = DB::table('traning_details')->where('id', $id)->first();

            // File exist hai to delete from folder
            if ($traning && $traning->file) {
                $filePath = public_path('uploads/traning_files/' . $traning->file);
                if (file_exists($filePath)) {
                    unlink($filePath);
                }
            }

            // Delete from database
            DB::table('traning_details')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('traning.details.index')->with('success', 'Traning Details deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('traning.details.index')->with('error', 'Failed to delete Traning Details.');
        }
    }


    public function approved()
    {
        $traning_details = DB::table('traning_details')
            ->leftJoin('employees as approver', 'traning_details.approved_rejected_by', '=', 'approver.id')
            ->leftJoin('name_prefixes as approver_prefix', 'approver.prefix_id', '=', 'approver_prefix.id')
            ->leftjoin('employees', 'traning_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')

            ->leftjoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
            ->leftjoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
            ->leftjoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
            ->leftjoin('platforms', 'traning_details.platform', '=', 'platforms.id')
            ->select(
                'traning_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'type_of_tranings.name as type_of_traning',
                'mode_of_tranings.name as mode_of_traning',
                'organizing_institute_agency.name as organizing_institution_agency',
                'platforms.name as platform',

                'approver_prefix.prefix_name as approver_prefix_name',
                'approver.first_name as approver_first_name',
                'approver.last_name as approver_last_name'
            )
            ->where('traning_details.user_id', auth()->user()->id)
            ->where('traning_details.status', 1)
            ->orderBy('traning_details.id', 'DESC')
            ->get();


        return view('traning-details.approved', compact('traning_details'));
    }

    public function rejected()
    {
        $traning_details = DB::table('traning_details')
            ->leftJoin('employees as rejecter', 'traning_details.approved_rejected_by', '=', 'rejecter.id')
            ->leftJoin('name_prefixes as rejecter_prefix', 'rejecter.prefix_id', '=', 'rejecter_prefix.id')
            ->leftjoin('employees', 'traning_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')

            ->leftjoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
            ->leftjoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
            ->leftjoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
            ->leftjoin('platforms', 'traning_details.platform', '=', 'platforms.id')
            ->select(
                'traning_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'type_of_tranings.name as type_of_traning',
                'mode_of_tranings.name as mode_of_traning',
                'organizing_institute_agency.name as organizing_institution_agency',
                'platforms.name as platform',

                'rejecter_prefix.prefix_name as rejecter_prefix_name',
                'rejecter.first_name as rejecter_first_name',
                'rejecter.last_name as rejecter_last_name'
            )
            ->where('traning_details.user_id', auth()->user()->id)
            ->where('traning_details.status', 0)
            ->orderBy('traning_details.id', 'DESC')
            ->get();



        return view('traning-details.rejected', compact('traning_details'));
    }



    // Department Head award details Start

    public function department_head_pending()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $traning_details = DB::table('traning_details')
            ->leftjoin('employees', 'traning_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')

            ->leftjoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
            ->leftjoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
            ->leftjoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
            ->leftjoin('platforms', 'traning_details.platform', '=', 'platforms.id')
            ->select(
                'traning_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'type_of_tranings.name as type_of_traning',
                'mode_of_tranings.name as mode_of_traning',
                'organizing_institute_agency.name as organizing_institution_agency',
                'platforms.name as platform',
            )
            ->where('traning_details.status', 2)
            ->where('employees.department_id', $employee->department_id)
            ->orderBy('traning_details.id', 'DESC')
            ->get();

        return view('traning-details.department-head.pending', compact('traning_details'));
    }

    public function department_head_edit($id)
    {

        $traning_detail = DB::table('traning_details')->where('id', $id)->first();

        $type_of_traning = DB::table('type_of_tranings')->where('id',$traning_detail->type_of_traning)->first();
        $mode_of_traning = DB::table('mode_of_tranings')->where('id',$traning_detail->mode_of_traning)->first();
        $organizing_institution_agency = DB::table('organizing_institute_agency')->where('id',$traning_detail->organizing_institution_agency)->first();
        $platform = DB::table('platforms')->where('id',$traning_detail->platform)->first();


        return view('traning-details.department-head.edit', compact('traning_detail', 'type_of_traning', 'mode_of_traning', 'organizing_institution_agency','platform'));
    }

    public function department_head_update(Request $request, $id)
    {


        $request->validate([
            'status' => 'required',
            'comment' => 'required',
        ]);


        $timezone = "Asia/Kolkata";
        // Format time in 12-hour format with AM/PM
        $timeWithAmPm = Carbon::now($timezone)->format('Y-m-d h:i:s A');


        $updateData = [
            'status' => $request->status,
            'comment' => $request->comment,
            'approved_rejected_by' => auth()->user()->id,

            'approved_date' => null,
            'rejected_date' => null,
        ];

        if ($request->status == 0) {

            $updateData['rejected_date'] = now();

        } elseif ($request->status == 1) {

            $updateData['approved_date'] = now();
        }

        DB::table('traning_details')->where('id', $id)->update($updateData);

        return redirect()->route('traning.details.department_head_pending')->with('success', 'Traning Details updated successfully.');
    }

    public function department_head_approved()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();


        $traning_details = DB::table('traning_details')
            ->leftJoin('employees as approver', 'traning_details.approved_rejected_by', '=', 'approver.id')
            ->leftJoin('name_prefixes as approver_prefix', 'approver.prefix_id', '=', 'approver_prefix.id')
            ->leftjoin('employees', 'traning_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')

            ->leftjoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
            ->leftjoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
            ->leftjoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
            ->leftjoin('platforms', 'traning_details.platform', '=', 'platforms.id')
            ->select(
                'traning_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'type_of_tranings.name as type_of_traning',
                'mode_of_tranings.name as mode_of_traning',
                'organizing_institute_agency.name as organizing_institution_agency',
                'platforms.name as platform',

                'approver_prefix.prefix_name as approver_prefix_name',
                'approver.first_name as approver_first_name',
                'approver.last_name as approver_last_name'
            )
            ->where('traning_details.status', 1)
            ->where('employees.department_id', $employee->department_id)
            ->orderBy('traning_details.id', 'DESC')
            ->get();

        return view('traning-details.department-head.approved', compact('traning_details'));
    }

    public function department_head_rejected()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();



        $traning_details = DB::table('traning_details')
            ->leftJoin('employees as rejecter', 'traning_details.approved_rejected_by', '=', 'rejecter.id')
            ->leftJoin('name_prefixes as rejecter_prefix', 'rejecter.prefix_id', '=', 'rejecter_prefix.id')
            ->leftjoin('employees', 'traning_details.user_id', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')

            ->leftjoin('type_of_tranings', 'traning_details.type_of_traning', '=', 'type_of_tranings.id')
            ->leftjoin('mode_of_tranings', 'traning_details.mode_of_traning', '=', 'mode_of_tranings.id')
            ->leftjoin('organizing_institute_agency', 'traning_details.organizing_institution_agency', '=', 'organizing_institute_agency.id')
            ->leftjoin('platforms', 'traning_details.platform', '=', 'platforms.id')
            ->select(
                'traning_details.*',
                'employees.first_name',
                'employees.last_name',
                'designations.designation_name',
                'name_prefixes.prefix_name',
                'departments.department_name',
                'colleges.name as college_name',

                'type_of_tranings.name as type_of_traning',
                'mode_of_tranings.name as mode_of_traning',
                'organizing_institute_agency.name as organizing_institution_agency',
                'platforms.name as platform',

                'rejecter_prefix.prefix_name as rejecter_prefix_name',
                'rejecter.first_name as rejecter_first_name',
                'rejecter.last_name as rejecter_last_name'
            )
            ->where('traning_details.status', 0)
            ->where('employees.department_id', $employee->department_id)
            ->orderBy('traning_details.id', 'DESC')
            ->get();

        return view('traning-details.department-head.rejected', compact('traning_details'));
    }


    // Department Head award details End



}
