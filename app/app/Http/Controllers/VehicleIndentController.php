<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VehicleIndentController extends Controller
{

    public function index()
    {
        $vehicle_indents = DB::table('vehicle_indents')
            ->join('employees', 'vehicle_indents.name', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('vehicle_indents.*', 'employees.first_name', 'employees.last_name', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('vehicle_indents.user_id', auth()->user()->id)
            ->where('vehicle_indents.status', 2)
            ->orderBy('vehicle_indents.id', 'DESC')
            ->get();


        $employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.id', auth()->user()->id)
            ->first();

        $vehicle_types = DB::connection('mysql_second')->table('vehicle_types')->get();

        $vehicle_types_data = DB::connection('mysql_second')
            ->table('vehicle_types')
            ->pluck('name', 'id');

        foreach ($vehicle_indents as $item) {

            $item->vehicle_required = $vehicle_types_data[$item->vehicle_required] ?? 'N/A';
        }
        return view('vehicle-indent.index', compact('vehicle_indents', 'employee', 'vehicle_types'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name' => 'required',
            'designation' => 'required',
            'vehicle_required' => 'required',
            'date_and_time_when_required' => 'required',
            'place_where_required' => 'required',
            'detail_of_journey' => 'required',
            'probable_duration' => 'required',
            'nature_of_bussiness' => 'required',
            'name_of_the_scheme' => 'required',
            'journey_approved' => 'required',
            'status' => 'required',

        ]);


        // Create Indent Book using DB Query
        $vehicleIndent = DB::table('vehicle_indents')->insert([
            'name' => $request->name,
            'designation' => $request->designation,
            'vehicle_required' => $request->vehicle_required,
            'date_and_time_when_required' => $request->date_and_time_when_required,
            'place_where_required' => $request->place_where_required,
            'detail_of_journey' => $request->detail_of_journey,
            'probable_duration' => $request->probable_duration,
            'nature_of_bussiness' => $request->nature_of_bussiness,
            'name_of_the_scheme' => $request->name_of_the_scheme,
            'date_of_last_visit' => $request->date_of_last_visit,
            'journey_approved' => $request->journey_approved,
            'status' => $request->status,
            'user_id' => auth()->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('vehicle.indent.index')->with('success', 'Vehicle Indent added successfully.');
    }
    public function edit($id)
    {

        $vehicle_types = DB::connection('mysql_second')->table('vehicle_types')->get();
        $vehicleIndent = DB::table('vehicle_indents')->where('id', $id)->first();

        $employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.id', auth()->user()->id)
            ->first();


        return view('vehicle-indent.edit', compact('vehicleIndent', 'employee', 'vehicle_types'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
            'designation' => 'required',
            'vehicle_required' => 'required',
            'date_and_time_when_required' => 'required',
            'place_where_required' => 'required',
            'detail_of_journey' => 'required',
            'probable_duration' => 'required',
            'nature_of_bussiness' => 'required',
            'name_of_the_scheme' => 'required',
            'journey_approved' => 'required',
            'status' => 'required',
        ]);


        // Update the Indent Book record
        DB::table('vehicle_indents')->where('id', $id)->update([
            'name' => $request->name,
            'designation' => $request->designation,
            'vehicle_required' => $request->vehicle_required,
            'date_and_time_when_required' => $request->date_and_time_when_required,
            'place_where_required' => $request->place_where_required,
            'detail_of_journey' => $request->detail_of_journey,
            'probable_duration' => $request->probable_duration,
            'nature_of_bussiness' => $request->nature_of_bussiness,
            'name_of_the_scheme' => $request->name_of_the_scheme,
            'date_of_last_visit' => $request->date_of_last_visit,
            'journey_approved' => $request->journey_approved,
            'status' => 2,

            'department_head_status' => null,
            'department_head_approved_date' => null,
            'department_head_rejected_date' => null,
            'transport_head_status' => null,
            'transport_head_approved_date' => null,
            'transport_head_rejected_date' => null,
            'updated_at' => now(),
        ]);


        return redirect()->route('vehicle.indent.index')->with('success', 'Vehicle Indent updated successfully.');
    }
    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('vehicle_indents')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('vehicle.indent.index')->with('success', 'Vehicle Indent deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('vehicle.indent.index')->with('error', 'Failed to delete Vehicle Indent.');
        }
    }

    public function approved()
    {
        $vehicle_indents = DB::table('vehicle_indents')
            ->join('employees', 'vehicle_indents.name', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('vehicle_indents.*', 'employees.first_name', 'employees.last_name', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('vehicle_indents.user_id', auth()->user()->id)
            ->where('vehicle_indents.status', 1)
            ->where('vehicle_indents.department_head_status', 1)
            ->where('vehicle_indents.transport_head_status', 1)
            ->orderBy('vehicle_indents.id', 'DESC')
            ->get();


        $employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.id', auth()->user()->id)
            ->first();

        $vehicle_types = DB::connection('mysql_second')->table('vehicle_types')->get();

        $vehicle_types_data = DB::connection('mysql_second')
            ->table('vehicle_types')
            ->pluck('name', 'id');

        foreach ($vehicle_indents as $item) {

            $item->vehicle_required = $vehicle_types_data[$item->vehicle_required] ?? 'N/A';
        }
        return view('vehicle-indent.approved', compact('vehicle_indents', 'employee', 'vehicle_types'));
    }

    public function rejected()
    {
        $vehicle_indents = DB::table('vehicle_indents')
            ->join('employees', 'vehicle_indents.name', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('vehicle_indents.*', 'employees.first_name', 'employees.last_name', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('vehicle_indents.user_id', auth()->user()->id)
            ->where('vehicle_indents.status', 0)
            ->where('vehicle_indents.department_head_status', 0)
            ->where('vehicle_indents.transport_head_status', 0)
            ->orderBy('vehicle_indents.id', 'DESC')
            ->get();


        $employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.id', auth()->user()->id)
            ->first();

        $vehicle_types = DB::connection('mysql_second')->table('vehicle_types')->get();

        $vehicle_types_data = DB::connection('mysql_second')
            ->table('vehicle_types')
            ->pluck('name', 'id');

        foreach ($vehicle_indents as $item) {

            $item->vehicle_required = $vehicle_types_data[$item->vehicle_required] ?? 'N/A';
        }
        return view('vehicle-indent.rejected', compact('vehicle_indents', 'employee', 'vehicle_types'));
    }



    // Department Head vehicle indent Start

    public function department_head_pending()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $vehicle_indents = DB::table('vehicle_indents')
            ->join('employees', 'vehicle_indents.name', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('vehicle_indents.*', 'employees.first_name', 'employees.last_name', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.department_id', $employee->department_id)
            ->where('vehicle_indents.status', 2)
            ->where('vehicle_indents.department_head_status', null)
            ->where('vehicle_indents.transport_head_status', null)
            ->orderBy('vehicle_indents.id', 'DESC')
            ->get();

        $vehicle_types_data = DB::connection('mysql_second')
            ->table('vehicle_types')
            ->pluck('name', 'id');

        foreach ($vehicle_indents as $item) {

            $item->vehicle_required = $vehicle_types_data[$item->vehicle_required] ?? '';
        }
        return view('vehicle-indent.department-head.pending', compact('vehicle_indents'));
    }

    public function department_head_edit($id)
    {

        $vehicleIndent = DB::table('vehicle_indents')->where('id', $id)->where('status', 2)->first();

        $employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.id', $vehicleIndent->name)
            ->first();

        $vehicle_type = DB::connection('mysql_second')->table('vehicle_types')
            ->where('vehicle_types.id', $vehicleIndent->vehicle_required)
            ->first();


        return view('vehicle-indent.department-head.edit', compact('vehicleIndent', 'employee', 'vehicle_type'));
    }
    public function department_head_update(Request $request, $id)
    {

      
        $request->validate([
            'department_head_status' => 'required',
            'department_head_comment' => 'required',
        ]);


        $timezone = "Asia/Kolkata";

        // Format time in 12-hour format with AM/PM
        $timeWithAmPm = Carbon::now($timezone)->format('Y-m-d h:i:s A');


        // Optional: Check existence (will throw 404 if not found)
        $vehicle_indent = DB::table('vehicle_indents')->where('id', $id)->first();
        if (!$vehicle_indent) {
            abort(404, 'Vehicle Indent not found.');
        }

        $updateData = [
            'department_head_status' => $request->department_head_status,

            'department_head_approved_date' => null,
            'department_head_rejected_date' => null,
        ];

        if ($request->department_head_status == 0) {

            $previous = $vehicle_indent->department_head_rejected_comment ?? '';
            $newComment = $timeWithAmPm . ' - ' . $request->department_head_comment;
            $combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;


            $updateData['department_head_rejected_date'] = now();
            $updateData['transport_head_rejected_date'] = null;
            $updateData['transport_head_status'] = 0;
            $updateData['department_head_rejected_comment'] = $combined;
            $updateData['status'] = 0;

        } elseif ($request->department_head_status == 1) {

            $previous = $vehicle_indent->department_head_approved_comment ?? '';
            $newComment = $timeWithAmPm . ' - ' . $request->department_head_comment;
            $combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;

            $updateData['department_head_approved_date'] = now();
            $updateData['department_head_approved_comment'] = $combined;
        }

        DB::table('vehicle_indents')->where('id', $id)->update($updateData);

        return redirect()->route('vehicle.indent.department_head_pending')->with('success', 'Vehicle Indent updated successfully.');
    }

    public function department_head_approved()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $vehicle_indents = DB::table('vehicle_indents')
            ->join('employees', 'vehicle_indents.name', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('vehicle_indents.*', 'employees.first_name', 'employees.last_name', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.department_id', $employee->department_id)
            ->whereIn('vehicle_indents.status', [1, 2])
            ->where('vehicle_indents.department_head_status', 1)
            ->orderBy('vehicle_indents.id', 'DESC')
            ->get();

        $vehicle_types_data = DB::connection('mysql_second')
            ->table('vehicle_types')
            ->pluck('name', 'id');

        foreach ($vehicle_indents as $item) {

            $item->vehicle_required = $vehicle_types_data[$item->vehicle_required] ?? '';
        }
        return view('vehicle-indent.department-head.approved', compact('vehicle_indents'));
    }

    public function department_head_rejected()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $vehicle_indents = DB::table('vehicle_indents')
            ->join('employees', 'vehicle_indents.name', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('vehicle_indents.*', 'employees.first_name', 'employees.last_name', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.department_id', $employee->department_id)
            ->where('vehicle_indents.status', 0)
            ->where('vehicle_indents.department_head_status', 0)
            ->orderBy('vehicle_indents.id', 'DESC')
            ->get();

        $vehicle_types_data = DB::connection('mysql_second')
            ->table('vehicle_types')
            ->pluck('name', 'id');

        foreach ($vehicle_indents as $item) {

            $item->vehicle_required = $vehicle_types_data[$item->vehicle_required] ?? '';
        }
        return view('vehicle-indent.department-head.rejected', compact('vehicle_indents'));
    }


    // Department Head vehicle indent End

    // Transport Head vehicle indent Start

    public function transport_head_pending()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $vehicle_indents = DB::table('vehicle_indents')
            ->join('employees', 'vehicle_indents.name', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('vehicle_indents.*', 'employees.first_name', 'employees.last_name', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.department_id', $employee->department_id)
            ->where('vehicle_indents.status', 2)
            ->where('vehicle_indents.department_head_status', 1)
            ->where('vehicle_indents.transport_head_status', null)
            ->orderBy('vehicle_indents.id', 'DESC')
            ->get();

        $vehicle_types_data = DB::connection('mysql_second')
            ->table('vehicle_types')
            ->pluck('name', 'id');

        foreach ($vehicle_indents as $item) {

            $item->vehicle_required = $vehicle_types_data[$item->vehicle_required] ?? '';
        }
        return view('vehicle-indent.transport-head.pending', compact('vehicle_indents'));
    }

    public function transport_head_edit($id)
    {

        $vehicleIndent = DB::table('vehicle_indents')->where('id', $id)->where('status', 2)->first();

        $employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.id', $vehicleIndent->name)
            ->first();

        $vehicle_type = DB::connection('mysql_second')->table('vehicle_types')
            ->where('vehicle_types.id', $vehicleIndent->vehicle_required)
            ->first();


        return view('vehicle-indent.transport-head.edit', compact('vehicleIndent', 'employee', 'vehicle_type'));
    }
    public function transport_head_update(Request $request, $id)
    {
        $request->validate([
            'transport_head_status' => 'required',
            'transport_head_comment' => 'required',
        ]);

        $timezone = "Asia/Kolkata";

        // Format time in 12-hour format with AM/PM
        $timeWithAmPm = Carbon::now($timezone)->format('Y-m-d h:i:s A');


        // Optional: Check existence (will throw 404 if not found)
        $vehicle_indent = DB::table('vehicle_indents')->where('id', $id)->first();
        if (!$vehicle_indent) {
            abort(404, 'Vehicle Indent not found.');
        }

        $updateData = [
            'transport_head_status' => $request->transport_head_status,
            'transport_head_approved_date' => null,
            'transport_head_rejected_date' => null,
        ];

        if ($request->transport_head_status == 0) {

            
            $previous = $vehicle_indent->department_head_rejected_comment ?? '';
            $newComment = $timeWithAmPm . ' - ' . $request->transport_head_comment;
            $combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;



            $updateData['transport_head_rejected_date'] = now();
            $updateData['status'] = 0;
            $updateData['department_head_status'] = 0;
            $updateData['department_head_rejected_date'] = now();
            $updateData['department_head_approved_date'] = null;
            $updateData['transport_head_rejected_comment'] = $combined;

        } elseif ($request->transport_head_status == 1) {

            
            $previous = $vehicle_indent->transport_head_approved_comment ?? '';
            $newComment = $timeWithAmPm . ' - ' . $request->transport_head_comment;
            $combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;

            $updateData['transport_head_approved_date'] = now();
            $updateData['status'] = 1;
            $updateData['transport_head_approved_comment'] = $combined;
        }

        DB::table('vehicle_indents')->where('id', $id)->update($updateData);

        return redirect()->route('vehicle.indent.transport_head_pending')->with('success', 'Vehicle Indent updated successfully.');
    }

    public function transport_head_approved()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $vehicle_indents = DB::table('vehicle_indents')
            ->join('employees', 'vehicle_indents.name', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('vehicle_indents.*', 'employees.first_name', 'employees.last_name', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.department_id', $employee->department_id)
            ->where('vehicle_indents.status', 1)
            ->where('vehicle_indents.department_head_status', 1)
            ->where('vehicle_indents.transport_head_status', 1)
            ->orderBy('vehicle_indents.id', 'DESC')
            ->get();

        $vehicle_types_data = DB::connection('mysql_second')
            ->table('vehicle_types')
            ->pluck('name', 'id');

        foreach ($vehicle_indents as $item) {

            $item->vehicle_required = $vehicle_types_data[$item->vehicle_required] ?? '';
        }
        return view('vehicle-indent.transport-head.approved', compact('vehicle_indents'));
    }

    public function transport_head_rejected()
    {
        $employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

        $vehicle_indents = DB::table('vehicle_indents')
            ->join('employees', 'vehicle_indents.name', '=', 'employees.id')
            ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('designations', 'employees.designation_id', '=', 'designations.id')
            ->select('vehicle_indents.*', 'employees.first_name', 'employees.last_name', 'designations.designation_name', 'name_prefixes.prefix_name')
            ->where('employees.department_id', $employee->department_id)
            ->where('vehicle_indents.status', 0)
            ->where('vehicle_indents.department_head_status', 0)
            ->where('vehicle_indents.transport_head_status', 0)
            ->whereNotNull('vehicle_indents.transport_head_rejected_date')
            ->orderBy('vehicle_indents.id', 'DESC')
            ->get();

        $vehicle_types_data = DB::connection('mysql_second')
            ->table('vehicle_types')
            ->pluck('name', 'id');

        foreach ($vehicle_indents as $item) {

            $item->vehicle_required = $vehicle_types_data[$item->vehicle_required] ?? '';
        }
        return view('vehicle-indent.transport-head.rejected', compact('vehicle_indents'));
    }


    // Transport Head vehicle indent End

}
