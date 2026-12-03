<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\AnnouncementType;
use App\Models\College;
use App\Models\department;
use App\Models\Employee;
use App\Notifications\AnnouncementPublished;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;

class AnnouncementController extends Controller
{
    public function index()
    {
        $logged_user = auth()->user();

        if ($logged_user->role_users_id == 1) {
            $colleges = College::select('id', 'name')->get();
        } else {
            $employee_data = Employee::where('id', $logged_user->id)->first();
            $college_id = $employee_data->college_id ?? null;
            $colleges = $college_id
                ? College::where('id', $college_id)->select('id', 'name')->get()
                : College::select('id', 'name')->get();
        }

        if (request()->ajax()) {

            $query = Announcement::with(['college', 'announcementType']);

            if ($logged_user->role_users_id != 1) {
                $employee = Employee::find($logged_user->id);
                if ($employee) {
                    $query->where(function ($q) use ($employee) {
                        $q->where(function ($sub) use ($employee) {
                            $sub->where('college_id', $employee->college_id)
                                ->whereRaw("FIND_IN_SET(?, department_id)", [$employee->department_id]);
                        })->orWhere(function ($sub) use ($employee) {
                            $sub->where('college_id', $employee->college_id)
                                ->where(function ($nested) {
                                    $nested->whereNull('department_id')->orWhere('department_id', 0);
                                });
                        });
                    });
                }
            }

            if (request()->filled('announcement_type_id') && request()->announcement_type_id !== 'all') {
                $query->where('announcement_type_id', request()->announcement_type_id);
            }

            $announcements = $query->latest()->get();

            // Safely attach readable department names
            foreach ($announcements as $announcement) {
                $departmentIds = array_filter(explode(',', (string)$announcement->department_id));

                if (count($departmentIds) > 0) {
                    $deptNames = department::whereIn('id', $departmentIds)
                        ->pluck('department_name')
                        ->toArray();
                    $announcement->setAttribute('department_names', implode(', ', $deptNames));
                } else {
                    $announcement->setAttribute('department_names', trans('file.All_Department'));
                }
            }

            // DataTables Response
            return datatables()->of($announcements)
                ->setRowId(function ($a) {
                    return $a->id;
                })
                ->addColumn('announcement_type', function ($a) {
                    $typeName = $a->announcementType->name ?? 'General Announcement';
                    return '<span class="badge badge-pill text-white px-2 py-1" style="background: linear-gradient(135deg, #7C3AED 0%, #6366F1 100%) !important; color: #FFFFFF !important; font-size: 11.5px; font-weight: 600; display: inline-flex; align-items: center;"><i class="fa fa-tag mr-1" style="color: #FFFFFF !important;"></i><span style="color: #FFFFFF !important;">' . e($typeName) . '</span></span>';
                })
                ->addColumn('college', function ($a) { return $a->college->name ?? ''; })
                ->addColumn('department', function ($a) { return $a->department_names ?? trans('file.All_Department'); })
                ->addColumn('action', function ($data) {
                    $showBtn = '
                        <button type="button"
                            name="show"
                            id="' . $data->id . '"
                            class="show_new btn btn-success btn-sm">
                            <i class="dripicons-preview"></i>
                        </button>
                    ';

                    $editBtn = '
                        <button type="button"
                            name="edit"
                            id="' . $data->id . '"
                            class="edit btn btn-primary btn-sm">
                            <i class="dripicons-pencil"></i>
                        </button>
                    ';

                    $deleteBtn = '
                        <button type="button"
                            name="delete"
                            id="' . $data->id . '"
                            class="delete btn btn-danger btn-sm">
                            <i class="dripicons-trash"></i>
                        </button>
                    ';

                    return $showBtn . '&nbsp;&nbsp;' . $editBtn . '&nbsp;&nbsp;' . $deleteBtn;
                })
                ->rawColumns(['action', 'announcement_type'])
                ->make(true);
        }

        if ($logged_user->role_users_id != 1) {
            $employee = Employee::find($logged_user->id);

            $applyEmployeeScope = function ($q) use ($employee) {
                if ($employee) {
                    $q->where(function ($subQ) use ($employee) {
                        $subQ->where(function ($sub) use ($employee) {
                            $sub->where('college_id', $employee->college_id)
                                ->whereRaw("FIND_IN_SET(?, department_id)", [$employee->department_id]);
                        })->orWhere(function ($sub) use ($employee) {
                            $sub->where('college_id', $employee->college_id)
                                ->where(function ($nested) {
                                    $nested->whereNull('department_id')->orWhere('department_id', 0);
                                });
                        });
                    });
                }
            };

            $total_announcements_count = Announcement::where($applyEmployeeScope)->count();

            $announcement_types = AnnouncementType::where('status', 'Active')
                ->withCount(['announcements' => function ($q) use ($applyEmployeeScope) {
                    $applyEmployeeScope($q);
                }])
                ->orderBy('id', 'asc')
                ->get();
        } else {
            $announcement_types = AnnouncementType::where('status', 'Active')->withCount('announcements')->orderBy('id', 'asc')->get();
            $total_announcements_count = Announcement::count();
        }

        return view('organization.announcement.index', compact('colleges', 'announcement_types', 'total_announcements_count'));
    }

    public function store(Request $request)
    {
        // dd($request->all());
        $logged_user = auth()->user();

        $validator = Validator::make(
            $request->only('title', 'start_date', 'end_date', 'summary', 'description', 'is_notify', 'college_id', 'department_id', 'is_active', 'status'),
            [
                'title' => 'required|unique:announcements,title,',
                'start_date' => 'required',
                'end_date' => 'required',
                'college_id' => 'required',
                'status' => 'required',
            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $data = [];
        $data['title'] = $request->title;
        $data['announcement_type_id'] = $request->announcement_type_id;
        $data['start_date'] = $request->start_date;
        $data['end_date'] = $request->end_date;
        $data['summary'] = $request->summary;
        $data['description'] = $request->description;
        $data['college_id'] = $request->college_id;
        $data['added_by'] = $logged_user->username;
        $data['is_notify'] = $request->is_notify;
        $data['status'] = $request->status;

        // âœ… Support multiple departments (implode to comma-separated string)
        if ($request->department_id && $request->department_id != 0) {
            $data['department_id'] = implode(',', (array)$request->department_id);
        } else {
            $data['department_id'] = null;
        }

        $announcement = Announcement::create($data);

        // âœ… Notification logic (send to all employees in selected depts)
        if ($data['department_id'] == null) {
            $employee_id = Employee::where('college_id', $data['college_id'])
                ->where('is_active', 1)
                ->pluck('id');
        } else {
            $deptIds = explode(',', $data['department_id']);
            $employee_id = Employee::whereIn('department_id', $deptIds)
                ->where('is_active', 1)
                ->pluck('id');
        }

        $notifiable = User::whereIntegerInRaw('id', $employee_id)->get();
        Notification::send($notifiable, new AnnouncementPublished());

        return response()->json(['success' => __('Data Added successfully.')]);
    }

    public function show($id)
    {
        if (request()->ajax()) {
            $data = Announcement::with('announcementType')->findOrFail($id);
            $college_name = $data->college->name ?? '';
            $announcement_type_name = $data->announcementType->name ?? 'General Announcement';

            // âœ… Get multiple department names for modal
            if ($data->department_id) {
                $deptIds = explode(',', $data->department_id);
                $department_name = Department::whereIn('id', $deptIds)
                    ->pluck('department_name')
                    ->implode(', ');
            } else {
                $department_name = __('file.All_Department');
            }

            return response()->json([
                'data' => $data,
                'department_name' => $department_name,
                'college_name' => $college_name,
                'announcement_type_name' => $announcement_type_name,
            ]);
        }
    }

    public function edit($id)
    {
        if (request()->ajax()) {
            $data = Announcement::findOrFail($id);

            if ($data->college_id) {
                $departments = Department::where('college_id', $data->college_id)->select('id', 'department_name')->get();
            } else {
                $departments = Department::select('id', 'department_name')->get();
            }

            return response()->json(['data' => $data, 'departments' => $departments]);
        }
    }

    public function update(Request $request)
    {
        $logged_user = auth()->user();
        $id = $request->hidden_id;

        $validator = Validator::make(
            $request->only('title', 'start_date', 'end_date', 'summary', 'description', 'is_notify', 'college_id', 'department_id', 'is_active', 'status'),
            [
                'title' => 'required|unique:announcements,title,' . $id,
                'start_date' => 'required',
                'end_date' => 'required',
                'college_id' => 'required',
                'status' => 'required',
            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $data = [];
        $data['title'] = $request->title;
        $data['announcement_type_id'] = $request->announcement_type_id;
        $data['start_date'] = $request->start_date;
        $data['end_date'] = $request->end_date;
        $data['summary'] = $request->summary;
        $data['description'] = $request->description;
        $data['college_id'] = $request->college_id;
        $data['status'] = $request->status;
        $data['added_by'] = $logged_user->username;
        $data['is_notify'] = $request->is_notify;

        // âœ… Fix: multi-department support (implode)
        if ($request->department_id && $request->department_id != 0) {
            $data['department_id'] = implode(',', (array)$request->department_id);
        } else {
            $data['department_id'] = null;
        }

        Announcement::find($id)->update($data);

        // âœ… Notification update
        if ($data['department_id'] == null) {
            $employee_id = Employee::where('college_id', $data['college_id'])
                ->where('is_active', 1)
                ->pluck('id');
        } else {
            $deptIds = explode(',', $data['department_id']);
            $employee_id = Employee::whereIn('department_id', $deptIds)
                ->where('is_active', 1)
                ->pluck('id');
        }

        $notifiable = User::whereIntegerInRaw('id', $employee_id)->get();
        Notification::send($notifiable, new AnnouncementPublished());

        return response()->json(['success' => __('Data is successfully updated')]);
    }

    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['success' => 'This feature is disabled for demo!']);
        }

        Announcement::whereId($id)->delete();
        return response()->json(['success' => __('Data is successfully deleted')]);
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $announcement_id = $request['announcementIdArray'];
        $announcement = Announcement::whereIntegerInRaw('id', $announcement_id);
        if ($announcement->delete()) {
            return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Announcement')])]);
        } else {
            return response()->json(['error' => 'Error, selected announcements cannot be deleted']);
        }
    }
}
