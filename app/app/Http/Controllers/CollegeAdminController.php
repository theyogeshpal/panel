<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\User;
use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

class CollegeAdminController extends Controller
{
    public function index()
    {
        $colleges = College::all();
        $roles = Role::where('is_active', 1)->select('id', 'name')->get();

        if (request()->ajax()) {
            $college_admin = DB::table('users')
                ->leftJoin('roles', 'users.role_users_id', '=', 'roles.id')
                ->select('users.*', 'roles.name as role_name')
                ->where('users.role_users_id',3)
                ->orderBy('id','DESC')
                ->get();

            foreach ($college_admin as $head) {
                $collegeIds = explode(',', $head->college_id);
                $collegeIds = array_map('intval', $collegeIds);

                $collegeNames = DB::table('colleges')
                    ->whereIn('id', $collegeIds)
                    ->pluck('name')
                    ->toArray();

                $head->college_names = !empty($collegeNames) ? implode(', ', $collegeNames) : '';
            }

            return datatables()->of($college_admin)
                ->addColumn('checkbox', function ($data) {
                    return '<input type="checkbox" class="college_admin_checkbox" value="' . $data->id . '" style="cursor: pointer; border-radius: 4px; accent-color: #7C3AED; width: 16px; height: 16px;">';
                })

                ->addColumn('college_admin', function ($data) {
                    $fullName = trim(($data->first_name ?? '') . ' ' . ($data->last_name ?? ''));
                    $display = $fullName ?: ($data->username ?? 'College Admin');

                    $firstInitial = mb_substr($data->first_name ?: ($data->username ?: 'A'), 0, 1);
                    $lastInitial = mb_substr($data->last_name ?: '', 0, 1);
                    $initials = strtoupper($firstInitial . $lastInitial);

                    // Warm orange/amber gradient palette matching Image 1
                    $avatarGradients = [
                        'linear-gradient(135deg, #FB923C 0%, #EA580C 100%)',
                        'linear-gradient(135deg, #F97316 0%, #C2410C 100%)',
                        'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                        'linear-gradient(135deg, #F43F5E 0%, #BE123C 100%)',
                        'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)',
                        'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)',
                    ];
                    $gradient = $avatarGradients[abs(crc32($data->username ?? '')) % count($avatarGradients)];

                    $avatarHtml = '';
                    if (!empty($data->profile_photo) && file_exists(public_path('uploads/profile_photos/' . $data->profile_photo))) {
                        $avatarHtml = '<img src="' . asset('uploads/profile_photos/' . $data->profile_photo) . '" style="width:34px; height:34px; border-radius:50%; object-fit:cover; flex-shrink:0; border:2px solid #FFF; box-shadow:0 1px 3px rgba(0,0,0,0.1);">';
                    } else {
                        $avatarHtml = '<div style="width:34px; height:34px; min-width:34px; border-radius:50%; background:' . $gradient . '; color:#FFFFFF; display:inline-flex; align-items:center; justify-content:center; font-weight:600; font-size:12.5px; letter-spacing:0.3px; flex-shrink:0; box-shadow:0 2px 6px rgba(249,115,22,0.25);">' . e($initials) . '</div>';
                    }

                    return '<div style="display:flex; align-items:center; gap:11px;">' .
                           $avatarHtml .
                           '<span style="font-weight:600; color:#1E293B; font-size:13.5px; white-space:nowrap;">' . e($display) . '</span>' .
                           '</div>';
                })

                ->addColumn('email', function ($data) {
                    return '<span style="color:#64748B; font-size:13px; font-weight:400;">' . e($data->email ?: '—') . '</span>';
                })

                ->addColumn('status', function ($data) {
                    if ($data->is_active == 1) {
                        return '<span style="display:inline-flex; align-items:center; gap:6px; background-color:#E6F7F5; color:#0D9488; font-weight:500; font-size:12px; padding:4px 12px; border-radius:9999px; border:1px solid #CCFBF1;">' .
                               'Active <i class="fa fa-angle-down" style="font-size:11px; opacity:0.8;"></i></span>';
                    } else {
                        return '<span style="display:inline-flex; align-items:center; gap:6px; background-color:#FFF4E5; color:#D97706; font-weight:500; font-size:12px; padding:4px 12px; border-radius:9999px; border:1px solid #FEF3C7;">' .
                               'Pending <i class="fa fa-angle-down" style="font-size:11px; opacity:0.8;"></i></span>';
                    }
                })

                ->addColumn('college_names', function ($data) {
                    if (empty($data->college_names)) {
                        return '<span style="color:#94A3B8; font-size:13px;">—</span>';
                    }
                    $names = explode(', ', $data->college_names);
                    $html = '<div style="display:flex; flex-wrap:wrap; gap:4px; max-width:280px;">';
                    foreach ($names as $name) {
                        $html .= '<span style="background:#F3E8FF; color:#6B21A8; font-size:12px; font-weight:500; padding:3px 8px; border-radius:6px; border:1px solid #E9D5FF; line-height:1.3; display:inline-block;">' . e($name) . '</span>';
                    }
                    $html .= '</div>';
                    return $html;
                })

                ->addColumn('username', function ($data) {
                    return '<span style="color:#475569; font-size:13px; font-weight:500;">' . e($data->username ?: '—') . '</span>';
                })

                ->addColumn('contact_no', function ($data) {
                    return '<span style="color:#64748B; font-size:13px;">' . e($data->contact_no ?: '—') . '</span>';
                })

                ->addColumn('role_name', function ($data) {
                    return '<span style="background:#F8FAFC; color:#475569; font-size:11.5px; font-weight:600; padding:4px 9px; border-radius:6px; border:1px solid #E2E8F0; text-transform:capitalize; display:inline-block;">' . e($data->role_name ?: 'College Admin') . '</span>';
                })

                ->addColumn('action', function ($data) {
                    $buttons = '<div style="display:inline-flex; align-items:center; gap:8px;">';
                    if (auth()->user()->role_users_id == 1 || auth()->user()->can('edit-college_admin')) {
                        $buttons .= '<button type="button" name="edit" id="' . $data->id . '" class="edit circle-action-btn" title="Edit"><i class="fa fa-pencil"></i></button>';
                    }
                    $buttons .= '<button type="button" class="view-admin circle-action-btn" data-id="' . $data->id . '" title="View Details"><i class="fa fa-eye"></i></button>';
                    if (auth()->user()->role_users_id == 1 || auth()->user()->can('delete-college_admin')) {
                        $buttons .= '<button type="button" name="delete" id="' . $data->id . '" class="delete circle-action-btn delete-btn" title="Delete"><i class="fa fa-trash"></i></button>';
                    }
                    $buttons .= '</div>';
                    return $buttons;
                })

                ->rawColumns(['checkbox', 'college_admin', 'email', 'status', 'college_names', 'username', 'contact_no', 'role_name', 'action'])
                ->make(true);
        }

        return view('college-admin.index', compact('colleges', 'roles'));
    }


    public function store(Request $request)
    {
        if (auth()->user()->role_users_id != 1 && !auth()->user()->can('store-college_admin')) {
            return response()->json(['success' => __('You are not authorized')]);
        }

        $validator = Validator::make($request->all(), [
            'college_id' => 'required|array|min:1',
            'college_id.*' => 'exists:colleges,id',

            'first_name' => 'required',
            'last_name' => 'nullable',
            'email' => 'nullable|email|unique:users',
            'contact_no' => 'required|unique:users',
            'username' => 'required|unique:users',
            'role_users_id' => 'required',
            'password' => 'required|min:4|confirmed',
            'status' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // Check if employee is already assigned
        // if (User::where('college_head', $request->college_head)->exists()) {
        //     return response()->json(['errors' => ['This college head is already assigned.']]);
        // }

        User::create([
            'college_id' => implode(',', $request->college_id),
            'first_name' => $request->first_name,
            'last_name' => $request->last_name,
            'email' => $request->email,
            'contact_no' => $request->contact_no,
            'username' => $request->username,
            'role_users_id' => $request->role_users_id,
            'password' => bcrypt($request->password),
            'is_active' => $request->status,
        ]);

        return response()->json(['success' => __('College head assigned successfully.')]);
    }

    public function edit($id)
    {
        if (!request()->ajax()) return;

        $data = User::findOrFail($id);

        $collegeIds = explode(',', $data->college_id);
        $collegeIds = array_map('intval', $collegeIds);
        $collegeNames = DB::table('colleges')
            ->whereIn('id', $collegeIds)
            ->pluck('name')
            ->toArray();

        return response()->json([
            'data' => [
                'id' => $data->id,
                'college_id' => explode(',', $data->college_id),
                'college_names' => !empty($collegeNames) ? implode(', ', $collegeNames) : 'N/A',
                'first_name' => $data->first_name,
                'last_name' => $data->last_name,
                'username' => $data->username,
                'email' => $data->email,
                'contact_no' => $data->contact_no,
                'status' => $data->is_active,
                'created_at' => $data->created_at ? \Carbon\Carbon::parse($data->created_at)->format('d.m.Y') : '—',
            ],
        ]);
    }

    public function update(Request $request)
    {
        if (auth()->user()->role_users_id != 1 && !auth()->user()->can('edit-college_admin')) {
            return response()->json(['success' => __('You are not authorized')]);
        }

        $id = $request->hidden_id;

        $validator = Validator::make($request->only('college_id', 'first_name', 'last_name', 'email', 'contact_no', 'username', 'role_users_id', 'password', 'status','password_confirmation'), [
            'college_id' => 'required|array|min:1',
            'college_id.*' => 'exists:colleges,id',
        
            'first_name' => 'required',
            'last_name' => 'nullable',
        
            'email' => 'nullable|email|unique:users,email,' . $id,
            'contact_no' => 'required|unique:users,contact_no,' . $id,
            'username' => 'required|unique:users,username,' . $id,
        
            'role_users_id' => 'required',
            'password' => 'nullable|min:4|confirmed',
            'status' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // Check for duplicate assignment (ignore self)
        // if (User::where('college_head', $request->college_head)->where('id', '!=', $id)->exists()) {
        //     return response()->json(['errors' => ['This college head is already assigned to another record.']]);
        // }

        User::whereId($id)->update([
            'college_id' => implode(',', $request->college_id),
            'first_name' => $request->first_name,
            'last_name' => $request->last_name,
            'email' => $request->email,
            'contact_no' => $request->contact_no,
            'username' => $request->username,
            'role_users_id' => $request->role_users_id,
            'password' => bcrypt($request->password),
            'is_active' => $request->status,
        ]);

        return response()->json(['success' => __('Data is successfully updated')]);
    }

    public function delete($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['success' => 'This feature is disabled for demo!']);
        }

        if (auth()->user()->role_users_id != 1 && !auth()->user()->can('delete-college_admin')) {
            return response()->json(['success' => __('You are not authorized')]);
        }

        User::whereId($id)->delete();
        return response()->json(['success' => __('College Admin deleted successfully.')]);
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        if (auth()->user()->role_users_id != 1 && !auth()->user()->can('delete-college_admin')) {
            return response()->json(['success' => __('You are not authorized')]);
        }

        $deleted = User::whereIn('id', $request['college_adminIdArray'])->delete();
        return $deleted
            ? response()->json(['success' => __('Selected college Admin deleted successfully.')])
            : response()->json(['error' => 'Unable to delete selected college Admin.']);
    }
}
