<?php

namespace App\Http\Controllers;

// use App\Models\company;
use App\Models\office_shift;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Validator;

class OfficeShiftController extends Controller
{

	/**
	 * Display a listing of the resource.
	 *
	 * @return Response
	 * 
	 */
	public function index()
	{
		$logged_user = auth()->user();

		if ($logged_user->can('view-office_shift')) {
			if (request()->ajax()) {

				return datatables()->of(office_shift::get())
					->setRowId(fn($office_shift) => $office_shift->id)
					->addColumn('action', function ($data) {
						$button = '';
						if (auth()->user()->can('edit-office_shift')) {
							$button .= '<a id="' . $data->id . '" class="edit btn btn-primary btn-sm" href="' . route('office_shift.edit', $data->id) . '"><i class="dripicons-pencil"></i></a>';
							$button .= '&nbsp;&nbsp;';
						}
						// if (auth()->user()->can('delete-office_shift')) {
						// 	$button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
						// }
						return $button;
					})
					->rawColumns(['action'])
					->make(true);
			}

			return view('timesheet.office_shift.index');
		}

		return abort('403', __('You are not authorized'));
	}

	/**
	 * Show the form for creating a new resource.
	 *
	 * @return Response
	 */
	public function create()
	{
		$logged_user = auth()->user();

		if ($logged_user->can('store-office_shift')) {

			return view('timesheet.office_shift.create');
		}

		return abort('403', __('You are not authorized'));
	}

	/**
	 * Store a newly created resource in storage.
	 *
	 * @param Request $request
	 * @return Response
	 */
	public function store(Request $request)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('store-office_shift')) {
			$validator = Validator::make(
				$request->only(
					'shift_name',
					'shift_in',
					'shift_out',
					'relaxation_period',
				),
				[
					'shift_name' => 'required|unique:office_shifts,shift_name',
					'shift_in' => 'required',
					'shift_out' => 'required',
					'relaxation_period' => 'nullable',
				]
			);

			if ($validator->fails()) {
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [
				'shift_name' => $request->shift_name,
				'shift_in' => $request->shift_in,
				'shift_out' => $request->shift_out,
				'relaxation_period' => $request->relaxation_period,
			];

			office_shift::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}

		return response()->json(['success' => __('You are not authorized')]);
	}



	/**
	 * Display the specified resource.
	 *
	 * @param int $id
	 * @return Response
	 */
	public function show($id) {}

	/**
	 * Show the form for editing the specified resource.
	 *
	 * @param int $id
	 * @return Response
	 */
	public function edit($id)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('edit-office_shift')) {

			$office_shift = office_shift::findOrFail($id);

			return view('timesheet.office_shift.edit', compact('office_shift'));
		}
		return response()->json(['success' => __('You are not authorized')]);
	}


	/**
	 * Update the specified resource in storage.
	 *
	 * @param Request $request
	 * @param int $id
	 * @return Response
	 */
	public function update(Request $request)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('edit-office_shift')) {
			$id = $request->hidden_id;

			$validator = Validator::make(
				$request->only(
					'shift_name',
					'shift_in',
					'shift_out',
					'relaxation_period',
				),
				[
					'shift_name' => 'required|unique:office_shifts,shift_name,' . $id,
					'shift_in' => 'required',
					'shift_out' => 'required',
					'relaxation_period' => 'nullable',
				]
			);

			if ($validator->fails()) {
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [
				'shift_name' => $request->shift_name,
				'shift_in' => $request->shift_in,
				'shift_out' => $request->shift_out,
				'relaxation_period' => $request->relaxation_period,
			];

			office_shift::whereId($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		}

		return response()->json(['success' => __('You are not authorized')]);
	}


	/**
	 * Remove the specified resource from storage.
	 *
	 * @param int $id
	 * @return Response
	 */
	public function destroy($id)
	{
		if (!env('USER_VERIFIED')) {
			return response()->json(['error' => 'This feature is disabled for demo!']);
		}
		$logged_user = auth()->user();

		if ($logged_user->can('delete-office_shift')) {
			office_shift::whereId($id)->delete();

			return response()->json(['success' => __('Data is successfully deleted')]);
		}

		return response()->json(['success' => __('You are not authorized')]);
	}

	public function delete_by_selection(Request $request)
	{
		if (!env('USER_VERIFIED')) {
			return response()->json(['error' => 'This feature is disabled for demo!']);
		}
		$logged_user = auth()->user();

		if ($logged_user->can('delete-office_shift')) {

			$office_shift_id = $request['officeShiftIdArray'];
			$office_shift = office_shift::whereIntegerInRaw('id', $office_shift_id);
			if ($office_shift->delete()) {
				return response()->json(['success' => __('Multi Delete', ['key' => __('Office Shift')])]);
			} else {
				return response()->json(['error' => 'Error,selected shifts can not be deleted']);
			}
		}

		return response()->json(['success' => __('You are not authorized')]);
	}
}
