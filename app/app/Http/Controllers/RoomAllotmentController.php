<?php

namespace App\Http\Controllers;

use App\Models\RoomAllotment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RoomAllotmentController extends Controller
{


    public function index()
    {
        $user = auth()->user();

        $room_allotments = RoomAllotment::leftJoin('employees', 'room_allotments.employee_id', '=', 'employees.id')
            ->leftJoin('colleges', 'room_allotments.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'room_allotments.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'room_allotments.designation_id', '=', 'designations.id')
            ->select(
                'room_allotments.*',
                DB::raw("CONCAT(employees.first_name, ' ', employees.last_name) as employee_name"),
                'colleges.name as college_name',
                'departments.department_name as department_name',
                'designations.designation_name as designation_name'
            )
            ->where('room_allotments.employee_id', $user->id)
            ->where('room_allotments.status', 2)
            ->get();


        $employee = DB::table('employees')->where('id', $user->id)->first();

        $college = DB::table('colleges')->where('id', $employee->college_id)->first();
        $department = DB::table('departments')->where('id', $employee->department_id)->first();
        $designation = DB::table('designations')->where('id', $employee->designation_id)->first();

        return view('room-allotment.index', compact('room_allotments', 'college', 'department', 'employee', 'designation'));
    }
    public function store(Request $request)
    {
        $request->validate([
            'college_id' => 'required',
            'department_id' => 'required',
            'employee_id' => 'required',
            'designation_id' => 'required',
            'file' => 'required|file|mimes:pdf,doc,docx',
            'status' => 'required',
        ]);

        $file = $request->file('file');
        $fileName = time() . '_' . $file->getClientOriginalName();
        $file->move(public_path('room_allotments'), $fileName);

        RoomAllotment::create([
            'college_id' => $request->college_id,
            'department_id' => $request->department_id,
            'employee_id' => $request->employee_id,
            'designation_id' => $request->designation_id,
            'file' => $fileName,
            'status' => $request->status,
        ]);

        return redirect()->route('room.allotment.index')->with('success', 'Room Allotment created successfully.');
    }

    public function edit($id)
    {
        $room_allotment = RoomAllotment::where('id', $id)->first();

        $college = DB::table('colleges')->where('id', $room_allotment->college_id)->first();
        $department = DB::table('departments')->where('id', $room_allotment->department_id)->first();
        $employee = DB::table('employees')->where('id', $room_allotment->employee_id)->first();
        $designation = DB::table('designations')->where('id', $room_allotment->designation_id)->first();

        return view('room-allotment.edit', compact('room_allotment', 'college', 'department', 'employee', 'designation'));
    }

    public function update(Request $request, $id)
    {
        $request->validate([
            'college_id' => 'required',
            'department_id' => 'required',
            'employee_id' => 'required',
            'designation_id' => 'required',
            'file' => 'nullable|file|mimes:pdf,doc,docx',
            'status' => 'required',
        ]);

        $room_allotment = RoomAllotment::findOrFail($id);

        if ($request->hasFile('file')) {
            // Delete old file if exists
            if ($room_allotment->file) {
                $oldFilePath = public_path('room_allotments/' . $room_allotment->file);
                if (file_exists($oldFilePath)) {
                    unlink($oldFilePath);
                }
            }

            // Upload new file
            $file = $request->file('file');
            $fileName = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path('room_allotments'), $fileName);
            $room_allotment->file = $fileName;
        }

        $room_allotment->update([
            'college_id' => $request->college_id,
            'department_id' => $request->department_id,
            'employee_id' => $request->employee_id,
            'designation_id' => $request->designation_id,
            'status' => $request->status,
        ]);

        return redirect()->route('room.allotment.index')->with('success', 'Room Allotment updated successfully.');
    }

    public function destroy($id)
    {
        $room_allotment = RoomAllotment::findOrFail($id);

        // Delete file if exists
        if ($room_allotment->file) {
            $filePath = public_path('room_allotments/' . $room_allotment->file);
            if (file_exists($filePath)) {
                unlink($filePath);
            }
        }

        // Delete room allotment record
        $room_allotment->delete();

        return redirect()->route('room.allotment.index')->with('success', 'Room Allotment deleted successfully.');
    }


    public function approved()
    {
        $user = auth()->user();

        $room_allotments = RoomAllotment::leftJoin('employees', 'room_allotments.employee_id', '=', 'employees.id')
            ->leftJoin('colleges', 'room_allotments.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'room_allotments.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'room_allotments.designation_id', '=', 'designations.id')
            ->select(
                'room_allotments.*',
                DB::raw("CONCAT(employees.first_name, ' ', employees.last_name) as employee_name"),
                'colleges.name as college_name',
                'departments.department_name as department_name',
                'designations.designation_name as designation_name'
            )
            ->where('room_allotments.employee_id', $user->id)
            ->where('room_allotments.status', 1)
            ->get();


        return view('room-allotment.approved', compact('room_allotments'));
    }

    public function rejected()
    {
        $user = auth()->user();

        $room_allotments = RoomAllotment::leftJoin('employees', 'room_allotments.employee_id', '=', 'employees.id')
            ->leftJoin('colleges', 'room_allotments.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'room_allotments.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'room_allotments.designation_id', '=', 'designations.id')
            ->select(
                'room_allotments.*',
                DB::raw("CONCAT(employees.first_name, ' ', employees.last_name) as employee_name"),
                'colleges.name as college_name',
                'departments.department_name as department_name',
                'designations.designation_name as designation_name'
            )
            ->where('room_allotments.employee_id', $user->id)
            ->where('room_allotments.status', 0)
            ->get();


        return view('room-allotment.rejected', compact('room_allotments'));
    }

    public function rejected_edit($id)
    {
        $room_allotment = RoomAllotment::where('id', $id)->first();

        $college = DB::table('colleges')->where('id', $room_allotment->college_id)->first();
        $department = DB::table('departments')->where('id', $room_allotment->department_id)->first();
        $employee = DB::table('employees')->where('id', $room_allotment->employee_id)->first();
        $designation = DB::table('designations')->where('id', $room_allotment->designation_id)->first();

        return view('room-allotment.rejected_re_submit', compact('room_allotment', 'college', 'department', 'employee', 'designation'));
    }
    
    public function rejected_store(Request $request)
    {
        $request->validate([
            'college_id' => 'required',
            'department_id' => 'required',
            'employee_id' => 'required',
            'designation_id' => 'required',
            'file' => 'required|file|mimes:pdf,doc,docx',
            'status' => 'required',
        ]);

        $file = $request->file('file');
        $fileName = time() . '_' . $file->getClientOriginalName();
        $file->move(public_path('room_allotments'), $fileName);

        RoomAllotment::create([
            'college_id' => $request->college_id,
            'department_id' => $request->department_id,
            'employee_id' => $request->employee_id,
            'designation_id' => $request->designation_id,
            'file' => $fileName,
            'status' => $request->status,
        ]);

        return redirect()->route('room.allotment.index')->with('success', 'Room Allotment created successfully.');
    }


    // department head start

    public function department_head_pending()
    {


        $room_allotments = RoomAllotment::leftJoin('employees', 'room_allotments.employee_id', '=', 'employees.id')
            ->leftJoin('colleges', 'room_allotments.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'room_allotments.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'room_allotments.designation_id', '=', 'designations.id')
            ->select(
                'room_allotments.*',
                DB::raw("CONCAT(employees.first_name, ' ', employees.last_name) as employee_name"),
                'colleges.name as college_name',
                'departments.department_name as department_name',
                'designations.designation_name as designation_name'
            )
            ->where('room_allotments.status', 2)
            ->get();



        return view('room-allotment.department-head.pending', compact('room_allotments'));
    }
    public function department_head_approved()
    {


        $room_allotments = RoomAllotment::leftJoin('employees', 'room_allotments.employee_id', '=', 'employees.id')
            ->leftJoin('colleges', 'room_allotments.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'room_allotments.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'room_allotments.designation_id', '=', 'designations.id')
            ->select(
                'room_allotments.*',
                DB::raw("CONCAT(employees.first_name, ' ', employees.last_name) as employee_name"),
                'colleges.name as college_name',
                'departments.department_name as department_name',
                'designations.designation_name as designation_name'
            )
            ->where('room_allotments.status', 1)
            ->get();


        return view('room-allotment.department-head.approved', compact('room_allotments'));
    }
    public function department_head_rejected()
    {
        $room_allotments = RoomAllotment::leftJoin('employees', 'room_allotments.employee_id', '=', 'employees.id')
            ->leftJoin('colleges', 'room_allotments.college_id', '=', 'colleges.id')
            ->leftJoin('departments', 'room_allotments.department_id', '=', 'departments.id')
            ->leftJoin('designations', 'room_allotments.designation_id', '=', 'designations.id')
            ->select(
                'room_allotments.*',
                DB::raw("CONCAT(employees.first_name, ' ', employees.last_name) as employee_name"),
                'colleges.name as college_name',
                'departments.department_name as department_name',
                'designations.designation_name as designation_name'
            )
            ->where('room_allotments.status', 0)
            ->get();


        return view('room-allotment.department-head.rejected', compact('room_allotments'));
    }
    public function department_head_edit($id)
    {
        $room_allotment = RoomAllotment::where('id', $id)->first();

        $college = DB::table('colleges')->where('id', $room_allotment->college_id)->first();
        $department = DB::table('departments')->where('id', $room_allotment->department_id)->first();
        $employee = DB::table('employees')->where('id', $room_allotment->employee_id)->first();
        $designation = DB::table('designations')->where('id', $room_allotment->designation_id)->first();

        return view('room-allotment.department-head.edit', compact('room_allotment', 'college', 'department', 'employee', 'designation'));
    }

    public function department_head_update(Request $request, $id)
    {
        $request->validate([
            'college_id' => 'required',
            'department_id' => 'required',
            'employee_id' => 'required',
            'designation_id' => 'required',
            'status' => 'required',
        ]);

        $room_allotment = RoomAllotment::findOrFail($id);

        if ($request->status == 0) {
            // Rejected
            $request->validate([
                'reason' => 'required|string|max:255',
            ]);

            $updateData['status'] = $request->status;
            $updateData['reason'] = $request->reason;
            $updateData['rejected_date'] = now();
            $updateData['approved_date'] = null; // clear approved_date
        } elseif ($request->status == 1) {
            // Approved
            $updateData['status'] = $request->status;
            $updateData['approved_date'] = now();
            $updateData['reason'] = null; // clear reason
            $updateData['rejected_date'] = null; // clear rejected_date
        }

        $room_allotment->update($updateData);

        return redirect()->route('room.allotment.department_head_pending')->with('success', 'Room Allotment updated successfully.');
    }


    // department head end

}
