<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class JobExtentionController extends Controller
{

    public function index()
    {

        $job_extentions = DB::table('job_extentions')
            ->where('job_extentions.employee_id', auth()->user()->id)
            ->where('job_extentions.status', 2)
            ->select('job_extentions.*')
            ->get();

        return view('job-extention.index', compact('job_extentions'));
    }

    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'extention_date' => 'required',
            'document_file' => 'required',
            'remarks' => 'nullable',

        ]);


        // Handle file upload
        $filename = null;
        if ($request->hasFile('document_file')) {
            $file = $request->file('document_file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/job_extention_files'), $filename);
        }

        // Create Job Extention using DB Query
        DB::table('job_extentions')->insert([
            'extention_date'                        => $request->extention_date,
            'document_file'                         => $filename,
            'remarks'                               => $request->remarks,
            'status'                                => 2,
            'employee_id'                           => auth()->user()->id,
            'created_at'                            => now(),
            'updated_at'                            => now(),
        ]);


        return redirect()->route('job.extention.index')->with('success', 'Job Extention added successfully.');
    }

    public function edit($id)
    {
        // Fetch the Job Extention record
        $job_extention = DB::table('job_extentions')->where('id', $id)->first();

        // Return view with data
        return view('job-extention.edit', compact('job_extention'));
    }


    public function update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'extention_date' => 'required',
            'document_file' => 'nullable',
            'remarks' => 'nullable',
        ]);

        $existingRecord = DB::table('job_extentions')->where('id', $id)->first();
        // Handle file upload if exists

        if ($request->hasFile('document_file')) {
            $file = $request->file('document_file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));

            // Define upload path
            $uploadPath = public_path('uploads/job_extention_files');

            // Create directory if not exists
            if (!file_exists($uploadPath)) {
                mkdir($uploadPath, 0777, true);
            }

            // Delete old file if exists
            if (!empty($existingRecord->document_file) && file_exists($uploadPath . '/' . $existingRecord->document_file)) {
                unlink($uploadPath . '/' . $existingRecord->document_file);
            }

            // Move new file
            $file->move($uploadPath, $filename);

            // Add file name to update data
            $updateData['file'] = $filename;
        } else {
            $filename = $existingRecord->document_file;
        }


        // Update the Job Extention record
        DB::table('job_extentions')->where('id', $id)->update([
            'extention_date'                        => $request->extention_date,
            'document_file'                         => $filename,
            'remarks'                               => $request->remarks,
            'status'                                => 2,
            'employee_id'                           => auth()->user()->id,
            'updated_at'                            => now(),
        ]);


        // Redirect with success message
        return redirect()->route('job.extention.index')->with('success', 'Job Extention updated successfully.');
    }


    public function destroy($id)
    {
        DB::beginTransaction();

        try {

            DB::table('job_extentions')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('job.extention.index')->with('success', 'Job Extention deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('job.extention.index')->with('error', 'Failed to delete Job Extention.');
        }
    }


    // approved list
    public function approved_list()
    {

        $job_extentions = DB::table('job_extentions')
            ->where('job_extentions.employee_id', auth()->user()->id)
            ->where('job_extentions.status', 1)
            ->select(
                'job_extentions.*',
            )
            ->get();

        // dd($storeMasters);
        return view('job-extention.approved', compact('job_extentions'));
    }

    // rejected list
    public function rejected_list()
    {

        $job_extentions = DB::table('job_extentions')

            ->where('job_extentions.employee_id', auth()->user()->id)
            ->where('job_extentions.status', 0)
            ->select(
                'job_extentions.*',

            )
            ->get();


        // dd($storeMasters);
        return view('job-extention.rejected', compact('job_extentions'));
    }



    // Approval start

    public function Approval_pending()
    {

        $job_extentions = DB::table('job_extentions')
            ->leftJoin('employees', 'job_extentions.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->where('job_extentions.status', 2)
            ->select(
                'job_extentions.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',

            )
            ->get();


        // dd($storeMasters);
        return view('job-extention.approval.index', compact('job_extentions'));
    }

    public function Approval_edit($id)
    {
        // Fetch the Job Extention record

        $job_extention = DB::table('job_extentions')
            ->leftJoin('employees', 'job_extentions.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->where('job_extentions.id', $id)
            ->select(
                'job_extentions.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',

            )
            ->first();

        // Return view with data
        return view('job-extention.approval.edit', compact('job_extention'));
    }

    public function Approval_update(Request $request, $id)
    {
        // Validate the input
        $request->validate([
            'status' => 'required',
            'approval_remarks' => 'required',
            'approval_document_file' => 'nullable',
        ]);

        // Handle file upload
        $filename = null;
        if ($request->hasFile('approval_document_file')) {
            $file = $request->file('approval_document_file');
            $filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
            $file->move(public_path('uploads/job_extention_files'), $filename);
        }

        if ($request->status == 1) {


            // Update the record
            DB::table('job_extentions')->where('id', $id)->update([
                'status'                        => $request->status,
                'approval_remarks'              => $request->approval_remarks,
                'approval_document_file'        => $filename,
                'approval_date'                 => now(),
                'updated_at'                    => now(),
            ]);

            $job_extention_data = DB::table('job_extentions')->where('id', $id)->first();
            $employee_data = DB::table('employees')->where('id',  $job_extention_data->employee_id)->first();

            // Update the record
            DB::table('job_extentions')->where('id', $id)->update([
                'previous_exit_date'            => $employee_data->exit_date,
                'updated_at'                    => now(),
            ]);

            // Update the record
            DB::table('employees')->where('id', $job_extention_data->employee_id)->update([
                'exit_date'                         => $job_extention_data->extention_date,
                'updated_at'                        => now(),
            ]);

        } else {

            // Update the record
            DB::table('job_extentions')->where('id', $id)->update([
                'status'                        => $request->status,
                'approval_remarks'              => $request->approval_remarks,
                'approval_document_file'        => $filename,
                'approval_date'                 => now(),
                'updated_at'                    => now(),
            ]);
        }


        // Redirect with success message
        return redirect()->route('job.extention.approval.pending.list')->with('success', 'Job Extention updated successfully.');
    }

    public function Approval_approved()
    {

        $job_extentions = DB::table('job_extentions')
            ->leftJoin('employees', 'job_extentions.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->whereIn('job_extentions.status', [1])

            ->select(
                'job_extentions.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',
            )
            ->get();


        // dd($storeMasters);
        return view('job-extention.approval.approved', compact('job_extentions'));
    }

    public function Approval_rejected()
    {

        $job_extentions = DB::table('job_extentions')
            ->leftJoin('employees', 'job_extentions.employee_id', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->leftJoin('colleges', 'employees.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'employees.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'employees.designation_id', '=', 'designations.id')
            ->where('job_extentions.status', 0)
            ->select(
                'job_extentions.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
                'colleges.name as college_name',
                'departments.department_name',
                'designations.designation_name',

            )
            ->get();

        return view('job-extention.approval.rejected', compact('job_extentions'));
    }

    // Approval end


}
