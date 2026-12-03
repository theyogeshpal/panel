<?php

namespace App\Http\Controllers;

use App\Models\AnnouncementType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AnnouncementTypeController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        $logged_user = auth()->user();
        if (!$logged_user || $logged_user->role_users_id != 1) {
            abort(403, __('You are not authorized to access this page.'));
        }

        if (request()->ajax()) {
            return datatables()->of(AnnouncementType::withCount('announcements')->orderBy('id', 'desc')->get())
                ->setRowId(function ($row) {
                    return $row->id;
                })
                ->addColumn('total_announcements', function ($data) {
                    $count = $data->announcements_count;
                    $badgeBg = $count > 0 ? 'background: linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%);' : 'background: #94a3b8;';
                    return '<span class="badge badge-pill text-white px-3 py-1" style="' . $badgeBg . ' font-size: 12px; font-weight: 600; box-shadow: 0 2px 6px rgba(124, 58, 237, 0.25);">'
                        . '<i class="fa fa-bullhorn mr-1"></i> ' . $count . ' ' . ($count == 1 ? 'Announcement' : 'Announcements')
                        . '</span>';
                })
                ->addColumn('action', function ($data) {
                    $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm" title="Edit" style="border-radius:6px; padding: 4px 10px;"><i class="dripicons-pencil"></i></button>';
                    $button .= '&nbsp;&nbsp;';
                    $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm" title="Delete" style="border-radius:6px; padding: 4px 10px;"><i class="dripicons-trash"></i></button>';
                    return $button;
                })
                ->rawColumns(['action', 'total_announcements'])
                ->make(true);
        }

        return view('organization.announcement_type.index');
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function store(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user && $logged_user->role_users_id == 1) {
            $validator = Validator::make(
                $request->only('name', 'status'),
                [
                    'name' => 'required|string|max:255|unique:announcement_types,name',
                    'status' => 'required|string|in:Active,Inactive',
                ],
                [
                    'name.required' => 'Announcement Type name is required.',
                    'name.unique' => 'This Announcement Type already exists.',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            AnnouncementType::create([
                'name' => trim($request->name),
                'status' => $request->status,
            ]);

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function edit($id)
    {
        $logged_user = auth()->user();
        if (!$logged_user || $logged_user->role_users_id != 1) {
            return response()->json(['error' => __('You are not authorized')], 403);
        }

        if (request()->ajax()) {
            $data = AnnouncementType::findOrFail($id);
            return response()->json([
                'data' => $data,
            ]);
        }
        return response()->json(['error' => __('Invalid Request')], 400);
    }

    /**
     * Update the specified resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user && $logged_user->role_users_id == 1) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('name', 'status'),
                [
                    'name' => 'required|string|max:255|unique:announcement_types,name,' . $id,
                    'status' => 'required|string|in:Active,Inactive',
                ],
                [
                    'name.required' => 'Announcement Type name is required.',
                    'name.unique' => 'This Announcement Type already exists.',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            AnnouncementType::whereId($id)->update([
                'name' => trim($request->name),
                'status' => $request->status,
            ]);

            return response()->json(['success' => __('Data is successfully updated')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy($id)
    {
        $logged_user = auth()->user();
        if ($logged_user && $logged_user->role_users_id == 1) {
            AnnouncementType::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Delete multiple selected records.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user && $logged_user->role_users_id == 1) {
            $ids = $request['announcementTypeIdArray'] ?? [];
            if (!empty($ids)) {
                AnnouncementType::whereIn('id', $ids)->delete();
                return response()->json(['success' => __('Data is successfully deleted')]);
            }
            return response()->json(['error' => 'No items selected'], 422);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }
}
